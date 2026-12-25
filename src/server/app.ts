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
import { sendProgress, TalkError } from "./progress.ts";
import { sampleTalk } from "./sample-result.ts";
import type { SarvamClient } from "./sarvam/client.ts";
import { createMockClient, isMockScenario, type MockScenario } from "./sarvam/mock.ts";

// 60 seconds of 16 kHz, 16-bit audio is under 2 MB, and it arrives in at most 4 pieces.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2_000_000, files: 4, fields: 10, fieldSize: 1000 },
});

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

  function clientFor(req: Request): SarvamClient {
    if (config.mode === "real") throw new Error("Real mode arrives in phase 4.");
    return createMockClient(scenarioFor(req), mockWaitMs);
  }

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, mode: config.mode });
  });

  app.post("/api/idea", upload.single("audio"), async (req, res) => {
    const language = readLanguage(req.body?.language);
    const audio = req.file;
    if (!language || !audio) {
      res.status(400).json({ error: "problem" satisfies ErrorCode });
      return;
    }
    await sendProgress<IdeaStep, IdeaResult>(res, async (step) => {
      const client = clientFor(req);
      step("listening");
      const { english } = await client.ideaToEnglish(audio.buffer, language);
      if (!english.trim()) throw new TalkError("no-speech");
      step("writing");
      return { english, talk: await client.makeTalk(english) };
    });
  });

  app.post("/api/talk", upload.array("audio"), async (req, res) => {
    const language = readLanguage(req.body?.language);
    const [piece] = (req.files ?? []) as Express.Multer.File[];
    if (!language || !piece) {
      res.status(400).json({ error: "problem" satisfies ErrorCode });
      return;
    }
    await sendProgress<TalkStep, TalkResult>(res, async (step) => {
      const client = clientFor(req);
      const scenario = scenarioFor(req);
      step("listening");
      const { words } = await client.transcribeTalk(piece.buffer);
      if (words.length === 0) throw new TalkError("no-speech");
      if (scenario === "no-english") throw new TalkError("no-english");
      step("measuring");
      const take = scenario === "second" ? "second" : "first";
      return sampleTalk(client, take, words, () => step("coaching"));
    });
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "problem" satisfies ErrorCode });
  });

  // One server and one link: the built page is served from here too.
  const dist = path.resolve("dist");
  if (existsSync(dist)) app.use(express.static(dist));

  const onError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
    if (res.headersSent) return next(error);
    const tooBig = error instanceof multer.MulterError;
    console.error(`request refused: ${error instanceof Error ? error.name : "unknown error"}`);
    res.status(tooBig ? 413 : 500).json({ error: "problem" satisfies ErrorCode });
  };
  app.use(onError);

  return app;
}
