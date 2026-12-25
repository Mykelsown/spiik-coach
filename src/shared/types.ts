/** Types used by both the page and the server. */

export type Language = "hi-IN" | "ta-IN";

export type Word = { text: string; start: number; end: number }; // seconds

export type EnglishTalk = {
  title: string;
  opening: string;
  middle: string;
  close: string;
  cues: [string, string, string]; // 3 to 6 words each
};

export type Measure = {
  key: "fillers" | "pace" | "pauses" | "clarity";
  value: number | null; // null means not measured, never 0
  unit: string;
  score: 1 | 2 | 3 | 4 | 5 | null;
  target: string; // the practice target in plain words
  note?: string; // for example "estimate"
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

export type Drill = { title: string; minutes: number; steps: string[]; why: string };

export type TalkWord = Word & { filler?: "hard" | "soft" };

export type TalkResult = {
  id: string;
  durationSeconds: number;
  transcript: string;
  words: TalkWord[];
  measures: Measure[];
  coaching: Coaching;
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
  | "offline"
  | "problem";

export type IdeaStep = "listening" | "writing";
export type TalkStep = "listening" | "measuring" | "coaching";

/**
 * The server answers with one JSON object per line, so the page can show real progress:
 * any number of steps, then either a result or an error.
 */
export type ProgressLine<Step, Result> = { step: Step } | { result: Result } | { error: ErrorCode };
