import { existsSync } from "node:fs";
import path from "node:path";
import express, { type ErrorRequestHandler, type Request } from "express";
import multer from "multer";
import type {
  ErrorCode,
  IdeaResult,
  IdeaStep,
  Language,
  TalkResult,
  TalkStep,
} from "../shared/types.ts";
import type { Config } from "./config.ts";
import { createLimiter } from "./limits.ts";
import { errorCodeFor, sendProgress, TalkError } from "./progress.ts";
import type { SarvamClient } from "./sarvam/client.ts";
import { SarvamError } from "./sarvam/http.ts";
import { createMockClient, isMockScenario, type MockScenario } from "./sarvam/mock.ts";
import { createRealClient } from "./sarvam/real.ts";
import { readPieces, scoreTalk } from "./talk.ts";
import { createTipStore } from "./tips.ts";
import { joinWavs, wavSeconds } from "./wav.ts";

// 60 seconds of 16 kHz, 16-bit audio is under 2 MB, and it arrives in at most 4 pieces.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2_000_000, files: 4, fields: 10, fieldSize: 1000 },
});

const LONGEST_IDEA_SECONDS = 30; // Sarvam's limit for one request

function readLanguage(value: unknown): Language | null {
  return value === "hi-IN" ? value : null;
}

function scenarioFor(req: Request): MockScenario {
  const asked = req.get("X-Mock-Scenario");
  return isMockScenario(asked) ? asked : "first";
}

export function createApp(config: Config, mockWaitMs?: number) {
  const app = express();
  app.disable("x-powered-by");

  const limiters = { idea: createLimiter(config), talk: createLimiter(config) };

  const tips = createTipStore();

  function visitorOf(req: Request): string {
    const fromHost = config.visitorHeader && req.get(config.visitorHeader);
    if (config.visitorHeader && !fromHost) {
      // Without it, every visitor looks like the host's proxy and they all share one limit.
      console.error(`no ${config.visitorHeader} header, so visitors share one hourly limit`);
    }
    return fromHost || req.socket.remoteAddress || "unknown";
  }

  /** Runs the work if this visitor has any left. A failure on Sarvam's side is not counted. */
  async function withinLimits<T>(
    kind: keyof typeof limiters,
    req: Request,
    work: () => Promise<T>,
  ): Promise<T> {
    const visitor = visitorOf(req);
    const refusal = limiters[kind].take(visitor);
    if (refusal) throw new TalkError(refusal);
    try {
      return await work();
    } catch (error) {
      if (error instanceof SarvamError) limiters[kind].giveBack(visitor);
      throw error;
    }
  }

  function clientFor(req: Request): SarvamClient {
    if (config.mode === "real" && config.apiKey) return createRealClient({ apiKey: config.apiKey });
    return createMockClient(scenarioFor(req), mockWaitMs);
  }

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: config.mode });
  });

  app.post("/api/idea", upload.array("audio"), async (req, res) => {
    const language = readLanguage(req.body?.language);
    // The page cuts every recording over 25 seconds. An idea still fits in one request, and a
    // translation needs the whole of it, so its pieces go back together here.
    const wavs = ((req.files ?? []) as Express.Multer.File[]).map((file) => file.buffer);
    const seconds = wavs.map(wavSeconds);
    const total = seconds.reduce<number>((sum, length) => sum + (length ?? Infinity), 0);
    if (!language || total === 0 || total > LONGEST_IDEA_SECONDS) {
      res.status(400).json({ error: "problem" satisfies ErrorCode });
      return;
    }
    await sendProgress<IdeaStep, IdeaResult>(res, (step) =>
      withinLimits("idea", req, async () => {
        const client = clientFor(req);
        step("listening");
        const { english } = await client.ideaToEnglish(joinWavs(wavs), language);
        if (!english.trim()) throw new TalkError("no-speech");
        step("writing");
        return { english, talk: await client.makeTalk(english) };
      }),
    );
  });

  app.post("/api/talk", upload.array("audio"), async (req, res) => {
    const language = readLanguage(req.body?.language);
    const files = (req.files ?? []) as Express.Multer.File[];
    const pieces = readPieces(
      files.map((file) => file.buffer),
      req.body?.starts,
    );
    if (!language || !pieces) {
      res.status(400).json({ error: "problem" satisfies ErrorCode });
      return;
    }
    await sendProgress<TalkStep, TalkResult>(res, (step) =>
      withinLimits("talk", req, async () => {
        const result = await scoreTalk(clientFor(req), pieces, language, step);
        if (result.coaching) tips.add(result.id, result.coaching.tipLocal, language);
        return result;
      }),
    );
  });

  // No limit of its own: a tip needs a talk, talks are limited, and each tip is voiced once.
  app.get("/api/talk/:id/tip-audio", async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      const voice = await tips.voice(req.params.id, clientFor(req));
      if (voice) res.type(voice.mime).send(voice.audio);
      else res.status(404).json({ error: "problem" satisfies ErrorCode });
    } catch (error) {
      const known = error instanceof SarvamError;
      console.error(`tip voice failed: ${known ? error.message : "unknown error"}`);
      res.status(502).json({ error: errorCodeFor(error) });
    }
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "problem" satisfies ErrorCode });
  });

  // One server and one link: the built page is served from here too.
  const dist = path.resolve("dist");
  if (existsSync(dist)) app.use(express.static(dist));

  const onError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) return next(error);
    const badUpload = error instanceof multer.MulterError;
    const reason = badUpload ? error.code : error instanceof Error ? error.name : "unknown error";
    console.error(`request refused: ${reason}`);
    res.status(badUpload ? 413 : 500).json({ error: "problem" satisfies ErrorCode });
  };
  app.use(onError);

  return app;
}
