import type {
  ErrorCode,
  IdeaResult,
  IdeaStep,
  Language,
  ProgressLine,
  TalkResult,
  TalkStep,
} from "../shared/types.ts";
import type { Recording } from "./audio/recording.ts";
import { mockScenario } from "./mock.ts";

export class ApiError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

/** Splits text that arrives in random chunks back into whole lines. */
export async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body
    .pipeThrough(new TextDecoderStream() as never)
    .getReader() as ReadableStreamDefaultReader<string>;
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    yield* lines.filter(Boolean);
  }
  if (rest) yield rest;
}

async function post<Step, Result>(
  path: string,
  form: FormData,
  scenario: string | null,
  onStep: (step: Step) => void,
): Promise<Result> {
  try {
    if (scenario === "offline") throw new Error("mock: offline");
    const headers: Record<string, string> = scenario ? { "X-Mock-Scenario": scenario } : {};
    const res = await fetch(path, { method: "POST", body: form, headers });
    if (scenario === "limit" || scenario === "daily-limit") throw new ApiError(scenario);
    if (!res.ok || !res.body) {
      const answer = (await res.json().catch(() => null)) as { error?: ErrorCode } | null;
      throw new ApiError(answer?.error ?? "problem");
    }
    for await (const line of readLines(res.body)) {
      const message = JSON.parse(line) as ProgressLine<Step, Result>;
      if ("error" in message) throw new ApiError(message.error);
      if ("result" in message) return message.result;
      onStep(message.step);
    }
  } catch (error) {
    throw error instanceof ApiError ? error : new ApiError("offline");
  }
  // The connection closed before a result came.
  throw new ApiError("offline");
}

export function sendIdea(
  recording: Recording,
  language: Language,
  onStep: (step: IdeaStep) => void,
): Promise<IdeaResult> {
  const form = new FormData();
  form.append("language", language);
  for (const piece of recording.pieces) form.append("audio", piece.wav, "idea.wav");
  return post("/api/idea", form, mockScenario(), onStep);
}

export function sendTalk(
  recording: Recording,
  language: Language,
  tryNumber: number,
  onStep: (step: TalkStep) => void,
): Promise<TalkResult> {
  const form = new FormData();
  form.append("language", language);
  form.append("starts", JSON.stringify(recording.pieces.map((piece) => piece.start)));
  recording.pieces.forEach((piece, i) => form.append("audio", piece.wav, `talk-${i}.wav`));
  return post("/api/talk", form, mockScenario() ?? (tryNumber > 1 ? "second" : null), onStep);
}

/** The spoken tip, or null when the server no longer has it. */
export async function fetchTipVoice(talkId: string, signal: AbortSignal): Promise<Blob | null> {
  const scenario = mockScenario();
  const headers: Record<string, string> = scenario ? { "X-Mock-Scenario": scenario } : {};
  const res = await fetch(`/api/talk/${talkId}/tip-audio`, { headers, signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error("no voice");
  return res.blob();
}
