/** Types used by both the page and the server. */
import type { Drill } from "../scoring/drills.ts";
import type { Measure } from "../scoring/measures.ts";
import type { Filler } from "../scoring/words.ts";

export type { Drill, Measure };

export type Language = "hi-IN" | "ta-IN";

export type Word = { text: string; start: number; end: number }; // seconds

export type EnglishTalk = {
  title: string;
  opening: string;
  middle: string;
  close: string;
  cues: [string, string, string]; // 3 to 6 words each
};

export type CoachInput = {
  transcript: string;
  measures: Measure[];
  weakest: Measure["key"]; // chosen by my code, never by the model
  language: Language;
};

export type Coaching = {
  strengthEnglish: string;
  strengthLocal: string;
  tipEnglish: string;
  tipLocal: string;
};

export type TalkWord = Word & { filler?: Filler };

export type TalkResult = {
  id: string;
  durationSeconds: number;
  transcript: string;
  words: TalkWord[];
  measures: Measure[];
  coaching: Coaching | null; // null when it could not be made
  drill: Drill;
};

export type IdeaResult = { english: string; talk: EnglishTalk };

export type ErrorCode =
  | "mic-refused"
  | "too-short"
  | "no-speech"
  | "no-english"
  | "busy"
  | "no-credits"
  | "limit"
  | "daily-limit"
  | "offline"
  | "problem";

export type IdeaStep = "listening" | "writing";
export type TalkStep = "listening" | "measuring" | "coaching";

/**
 * The server answers with one JSON object per line, so the page can show real progress:
 * any number of steps, then either a result or an error.
 */
export type ProgressLine<Step, Result> = { step: Step } | { result: Result } | { error: ErrorCode };
