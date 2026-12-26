import { randomUUID } from "node:crypto";
import { drillFor } from "../scoring/drills.ts";
import {
  measureClarity,
  measureFillers,
  measurePace,
  measurePauses,
  weakestOf,
} from "../scoring/measures.ts";
import { markFillers, withoutFillers } from "../scoring/words.ts";
import type { Language, TalkResult, TalkStep } from "../shared/types.ts";
import { joinPieces } from "./join.ts";
import { TalkError } from "./progress.ts";
import type { SarvamClient } from "./sarvam/client.ts";
import { wavSeconds } from "./wav.ts";

export type TalkPiece = { wav: Buffer; start: number; seconds: number };

const LONGEST_PIECE_SECONDS = 25;
const LONGEST_TALK_SECONDS = 60;

/** Checks the pieces again on the server. Returns null if they are not one whole recording. */
export function readPieces(wavs: Buffer[], startsJson: unknown): TalkPiece[] | null {
  let starts: unknown;
  try {
    starts = JSON.parse(String(startsJson));
  } catch {
    return null;
  }
  if (!Array.isArray(starts) || starts.length !== wavs.length || wavs.length === 0) return null;

  const pieces: TalkPiece[] = [];
  let next = 0;
  for (const [i, wav] of wavs.entries()) {
    const seconds = wavSeconds(wav);
    const start: unknown = starts[i];
    if (seconds === null || seconds > LONGEST_PIECE_SECONDS) return null;
    if (typeof start !== "number" || Math.abs(start - next) > 0.01) return null;
    pieces.push({ wav, start, seconds });
    next += seconds;
  }
  return next <= LONGEST_TALK_SECONDS + 0.01 ? pieces : null;
}

/** True when most of the letters are not the ones English uses, such as Devanagari. */
function isNotEnglish(text: string): boolean {
  const letters = text.match(/\p{L}/gu) ?? [];
  const latin = letters.filter((letter) => /\p{Script=Latin}/u.test(letter));
  return latin.length < letters.length / 2;
}

/** Coaching that fails is left out. The counted measures are still true without it. */
async function orNull<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work;
  } catch (error) {
    const known = error instanceof Error && ["SarvamError", "NotConnected"].includes(error.name);
    console.error(`left out of the result: ${known ? error.message : "unknown error"}`);
    return null;
  }
}

export async function scoreTalk(
  client: SarvamClient,
  pieces: TalkPiece[],
  language: Language,
  step: (name: TalkStep) => void,
): Promise<TalkResult> {
  step("listening");
  // One failed piece fails the whole talk, because half a talk would get the wrong score.
  const heard = await Promise.all(
    pieces.map(async ({ wav, start }) => ({ start, ...(await client.transcribeTalk(wav)) })),
  );
  const words = joinPieces(heard);
  if (words.length === 0) throw new TalkError("no-speech");
  const transcript = words.map((word) => word.text).join(" ");
  if (isNotEnglish(transcript)) throw new TalkError("no-english");

  step("measuring");
  const seconds = pieces.reduce((sum, piece) => sum + piece.seconds, 0);
  const clarity = await orNull(client.scoreClarity(withoutFillers(words)));
  const measures = [
    measureFillers(words, seconds),
    measurePace(words),
    measurePauses(words, seconds),
    measureClarity(clarity?.level ?? null),
  ];
  const weakest = weakestOf(measures);

  step("coaching");
  const coaching = await orNull(client.coach({ transcript, measures, weakest, language }));
  const score = measures.find((measure) => measure.key === weakest)?.score ?? 1;

  return {
    id: randomUUID(),
    durationSeconds: Math.round(seconds),
    transcript,
    words: markFillers(words),
    measures,
    coaching,
    drill: drillFor(weakest, score),
  };
}
