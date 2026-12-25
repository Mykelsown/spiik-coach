import type { Response } from "express";
import type { ErrorCode, ProgressLine } from "../shared/types.ts";
import { SarvamError } from "./sarvam/http.ts";

/** A problem the speaker can do something about. */
export class TalkError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
    this.name = "TalkError";
  }
}

export function errorCodeFor(error: unknown): ErrorCode {
  if (error instanceof TalkError) return error.code;
  if (error instanceof SarvamError) {
    if (error.kind === "busy") return "busy";
    if (error.kind === "no-credits") return "no-credits";
  }
  return "problem";
}

/** Runs the work and sends each step to the page as it starts, then the result or the error. */
export async function sendProgress<Step extends string, Result>(
  res: Response,
  work: (step: (name: Step) => void) => Promise<Result>,
): Promise<void> {
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Accel-Buffering", "no");
  const send = (line: ProgressLine<Step, Result>) => res.write(JSON.stringify(line) + "\n");
  try {
    send({ result: await work((step) => send({ step })) });
  } catch (error) {
    // Name and message only. My own errors never hold a transcript, and others are not trusted to.
    const known = error instanceof SarvamError || error instanceof TalkError;
    const cause = error instanceof Error ? error.name : "unknown error";
    console.error(`request failed: ${known ? error.message : cause}`);
    send({ error: errorCodeFor(error) });
  }
  res.end();
}
