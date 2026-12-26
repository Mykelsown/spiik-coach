import type { EnglishTalk, Word } from "../../shared/types.ts";
import type { SarvamClient } from "./client.ts";
import { SarvamError, sarvamPost, type HttpOptions } from "./http.ts";

/** The calls that arrive in phases 5 and 7. The page shows what is missing instead. */
class NotConnected extends Error {
  constructor(product: string) {
    super(`${product} is not connected yet`);
    this.name = "NotConnected";
  }
}

function speechForm(wav: Buffer, fields: Record<string, string>): FormData {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(wav)], { type: "audio/wav" }), "speech.wav");
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}

function readTranscript(answer: unknown): string {
  const transcript = (answer as { transcript?: unknown } | null)?.transcript;
  if (typeof transcript !== "string") {
    throw new SarvamError("bad-answer", 200, "/speech-to-text gave no transcript");
  }
  return transcript.trim();
}

function readWords(answer: unknown, transcript: string): Word[] {
  const words = (answer as { words?: unknown }).words ?? [];
  const isWord = (word: Partial<Word> | null) =>
    typeof word?.text === "string" && Number.isFinite(word.start) && Number.isFinite(word.end);
  if (!Array.isArray(words) || !words.every(isWord) || (transcript && words.length === 0)) {
    // Without times there is no pace and no pauses, and half a result is worse than none.
    throw new SarvamError("bad-answer", 200, "/speech-to-text gave no usable word times");
  }
  return words.map(({ text, start, end }: Word) => ({ text, start, end }));
}

/**
 * Stands in until Sarvam 105B is connected: the speaker's own translated words, split in three.
 * Nothing in it is made up.
 */
export function plainTalk(english: string): EnglishTalk {
  const sentences = english.match(/[^.?!]+[.?!]*/g)?.map((s) => s.trim()) ?? [english];
  const from = (i: number) => Math.ceil((i * sentences.length) / 3);
  const part = (i: number) => sentences.slice(from(i), from(i + 1));
  const cue = (i: number) =>
    (part(i)[0] ?? "")
      .split(" ")
      .slice(0, 5)
      .join(" ")
      .replace(/[.,?!]$/, "");
  return {
    title: "Your idea in English",
    opening: part(0).join(" "),
    middle: part(1).join(" "),
    close: part(2).join(" "),
    cues: [cue(0), cue(1), cue(2)],
  };
}

export function createRealClient(options: HttpOptions): SarvamClient {
  return {
    async ideaToEnglish(wav, language) {
      const answer = await sarvamPost(
        "/speech-to-text",
        () => speechForm(wav, { model: "saaras:v4", mode: "translate", language_code: language }),
        options,
      );
      return { english: readTranscript(answer) };
    },
    async transcribeTalk(wav) {
      const answer = await sarvamPost(
        "/speech-to-text",
        () =>
          speechForm(wav, {
            model: "saaras:v4",
            mode: "verbatim", // keeps the ums
            language_code: "en-IN",
            timestamp_granularity: "word",
          }),
        options,
      );
      const transcript = readTranscript(answer);
      return { transcript, words: readWords(answer, transcript) };
    },
    async makeTalk(english) {
      return plainTalk(english);
    },
    async scoreClarity() {
      throw new NotConnected("Prism");
    },
    async coach() {
      throw new NotConnected("Sarvam 105B");
    },
    async speak() {
      throw new NotConnected("Bulbul");
    },
  };
}
