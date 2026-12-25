import type { CoachInput, Coaching, EnglishTalk, Language, Word } from "../../shared/types.ts";

/** Every Sarvam call goes through this. There is a mock version and a real version. */
export interface SarvamClient {
  /** Speech in the speaker's own language in, English text out. */
  ideaToEnglish(wav: Buffer, language: Language): Promise<{ english: string }>;

  /** One piece of the English talk, 30 seconds at most. Times count from the start of the piece. */
  transcribeTalk(wav: Buffer): Promise<{ transcript: string; words: Word[] }>;

  makeTalk(english: string): Promise<EnglishTalk>;
  scoreClarity(cleanTranscript: string): Promise<{ level: 1 | 2 | 3 | 4 | 5; confidence: number }>;
  coach(input: CoachInput): Promise<Coaching>;
  speak(text: string, language: Language): Promise<{ audioBase64: string; mime: string }>;
}
