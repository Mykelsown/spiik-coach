import type { Word } from "../../shared/types.ts";
import { askForJson } from "./chat.ts";
import { askForClarity } from "./clarity.ts";
import type { SarvamClient } from "./client.ts";
import { coachQuestion } from "./coach.ts";
import { SarvamError, sarvamPost, type HttpOptions } from "./http.ts";
import { talkQuestion } from "./make-talk.ts";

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

function readAudio(answer: unknown): string {
  const audio = (answer as { audios?: unknown[] } | null)?.audios?.[0];
  if (typeof audio !== "string" || !audio) {
    throw new SarvamError("bad-answer", 200, "/text-to-speech gave no audio");
  }
  return audio;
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
      return askForJson(talkQuestion(english), options);
    },
    async scoreClarity(cleanTranscript) {
      return askForClarity(cleanTranscript, options);
    },
    async coach(input) {
      return askForJson(coachQuestion(input), options);
    },
    async speak(text, language) {
      const answer = await sarvamPost(
        "/text-to-speech",
        () => ({
          text,
          language_code: language,
          model: "bulbul:v4-flash",
          speaker: "roopa_hi_companion", // a Hindi voice, and Hindi is the only language so far
          output_audio_codec: "mp3",
          speech_sample_rate: 24000,
        }),
        options,
      );
      return { audioBase64: readAudio(answer), mime: "audio/mpeg" };
    },
  };
}
