import {
  FEWEST_WORDS_FOR_PACE,
  FILLERS_ARE_AN_ESTIMATE,
  FILLERS_UP_TO,
  LONG_PAUSE_SECONDS,
  PACE_WITHIN,
  PAUSES_UP_TO,
  TARGETS,
} from "./targets.ts";
import { cleanWord, isHardFiller } from "./words.ts";

export type Score = 1 | 2 | 3 | 4 | 5;
export type MeasureKey = "fillers" | "pace" | "pauses" | "clarity";
export type Measure = {
  key: MeasureKey;
  value: number | null; // null means not measured, never 0
  unit: string;
  score: Score | null;
  target: string;
  note?: string;
};
type TimedWord = { text: string; start: number; end: number };

const SENTENCE_END = /[.?!।]["'”’)]*$/u;

function upTo(rows: readonly { score: Score; max: number }[], value: number): Score {
  return rows.find((row) => value <= row.max)?.score ?? 1;
}

/** One decimal, and the score uses the same rounded number, so the page never disagrees with it. */
function perMinute(count: number, seconds: number): number {
  return Math.round((count / seconds) * 600) / 10;
}

export function measureFillers(words: TimedWord[], seconds: number): Measure {
  const value = perMinute(words.filter((word) => isHardFiller(word.text)).length, seconds);
  return {
    key: "fillers",
    value,
    unit: "a minute",
    score: upTo(FILLERS_UP_TO, value),
    target: TARGETS.fillers,
    ...(FILLERS_ARE_AN_ESTIMATE ? { note: "This count is an estimate." } : {}),
  };
}

export function measurePace(words: TimedWord[]): Measure {
  const base = { key: "pace", unit: "words a minute", target: TARGETS.pace } as const;
  const spoken = words.filter((word) => cleanWord(word.text) && !isHardFiller(word.text));
  const time = words.length ? words.at(-1)!.end - words[0]!.start : 0;
  if (spoken.length < FEWEST_WORDS_FOR_PACE || time <= 0) {
    return { ...base, value: null, score: null, note: "I heard too few words to measure this." };
  }
  const value = Math.round((spoken.length / time) * 60);
  const score = PACE_WITHIN.find((row) => value >= row.min && value <= row.max)?.score ?? 1;
  return { ...base, value, score };
}

export function measurePauses(words: TimedWord[], seconds: number): Measure {
  // With no punctuation I can't tell where a sentence ends, so every long gap counts.
  const punctuated = words.some((word) => SENTENCE_END.test(word.text));
  const long = words.filter((word, i) => {
    const before = words[i - 1];
    if (!before || word.start - before.end < LONG_PAUSE_SECONDS - 1e-6) return false;
    return !punctuated || !SENTENCE_END.test(before.text);
  });
  const value = perMinute(long.length, seconds);
  return {
    key: "pauses",
    value,
    unit: "a minute",
    score: upTo(PAUSES_UP_TO, value),
    target: TARGETS.pauses,
    ...(punctuated ? {} : { note: "This counts every long gap, even between sentences." }),
  };
}

export function measureClarity(level: Score | null): Measure {
  return {
    key: "clarity",
    value: level,
    unit: "out of 5",
    score: level,
    target: TARGETS.clarity,
  };
}

/** The lowest score. A tie goes to the first of fillers, pace, pauses, clarity. */
export function weakestOf(measures: Measure[]): MeasureKey {
  const order: MeasureKey[] = ["fillers", "pace", "pauses", "clarity"];
  const scored = order
    .map((key) => measures.find((measure) => measure.key === key))
    .filter((measure) => measure?.score != null) as (Measure & { score: Score })[];
  return scored.reduce((low, next) => (next.score < low.score ? next : low), scored[0]!).key;
}
