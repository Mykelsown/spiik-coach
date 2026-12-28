import type { Coaching, EnglishTalk, Word } from "../../shared/types.ts";
import type { SarvamClient } from "./client.ts";
import { wavSeconds } from "../wav.ts";
import { SarvamError } from "./http.ts";

/** What the mock should pretend. The page asks for one with ?mock=busy in its address. */
export const MOCK_SCENARIOS = [
  "first",
  "second",
  "busy",
  "no-credits",
  "no-speech",
  "no-english",
  "no-voice",
] as const;
export type MockScenario = (typeof MOCK_SCENARIOS)[number];

export function isMockScenario(value: unknown): value is MockScenario {
  return MOCK_SCENARIOS.includes(value as MockScenario);
}

const ROUGH_ENGLISH =
  "I want to open a small shop for repairing phones near my college. Every week some student has a broken screen. The nearest shop is forty minutes by bus, the whole afternoon goes. I will do screens and batteries first. Leave it in the morning, take it after the last class. I know this work. I need one small room and three months.";

const TALK: EnglishTalk = {
  title: "A phone repair shop near my college",
  opening:
    "Good morning. I want to open a small phone repair shop near my college. Every week, I meet a student with a broken screen and nowhere close to fix it.",
  middle:
    "The nearest repair shop is forty minutes away by bus. That is a whole afternoon lost. My shop would be a short walk from class. I would start with two simple jobs: screens and batteries. Students could leave a phone in the morning and collect it after their last lecture.",
  close:
    "I know this work, and I know these students. Give me one small room and three months, and I will show you that it can pay for itself.",
  cues: ["Broken screens, nowhere close", "A short walk from class", "One room, three months"],
};

// A number in square brackets is a silence, in seconds.
const FIRST_TRY = `Good morning. Um, I want to open a small, uh, phone repair shop near my college.
  Every week, um, I meet a student with a [3.4] broken screen and nowhere close to fix it. The nearest
  repair shop is, um, basically forty minutes away by bus. That is a whole afternoon lost. My shop
  would be, uh, a short walk from class. I would start with, you know, two simple jobs: screens
  and batteries. Students could leave a phone in the [2.1] um, morning and collect it after class.
  I know this work. Um, give me one small room and three months.`;

const SECOND_TRY = `Good morning. I want to open a small phone repair shop near my college. Every week,
  I meet a student with a broken screen and nowhere close to fix it. The nearest repair shop is, um,
  forty minutes away by bus. That is a whole afternoon lost. My shop would be a short walk from class.
  I would start with two simple jobs: screens and batteries. Students could leave a phone in the
  morning and collect it after their last lecture. I know this work, and I know these students.
  Give me, uh, one small room and three months, and I will show you that it can pay for itself.`;

const HINDI_TALK = "नमस्ते, मैं अपने कॉलेज के पास एक दुकान खोलना चाहता हूँ।";

const COACHING: Record<"first" | "second", Coaching> = {
  first: {
    strengthEnglish:
      "You said what you want in your very first line. That helps people follow you.",
    strengthLocal: "आपने पहली ही लाइन में अपनी बात कह दी। इससे सुनने वाले को समझने में आसानी होती है।",
    tipEnglish:
      "When you feel an um coming, close your mouth and breathe. A short silence is fine.",
    tipLocal: "जब “um” आने लगे, तो मुँह बंद करके एक साँस लीजिए। थोड़ी देर चुप रहना ठीक है।",
  },
  second: {
    strengthEnglish: "You kept going from start to finish without a long stop.",
    strengthLocal: "आप शुरू से अंत तक बिना लंबे रुके बोलते रहे।",
    tipEnglish: "Only two fillers left. Slow down a little just before a number or a name.",
    tipLocal: "अब बस दो बार अटके। कोई नंबर या नाम बोलने से पहले थोड़ा धीरे हो जाइए।",
  },
};

/** Gives every word in a script a believable start and end time. */
export function layOut(script: string): Word[] {
  const words: Word[] = [];
  let at = 0.6;
  for (const token of script.split(/\s+/)) {
    const silence = /^\[([\d.]+)\]$/.exec(token);
    if (silence) {
      at += Number(silence[1]);
      continue;
    }
    const end = at + 0.14 + token.length * 0.045;
    words.push({ text: token, start: Number(at.toFixed(2)), end: Number(end.toFixed(2)) });
    at = end + (/[.:]$/.test(token) ? 0.55 : 0.08);
  }
  return words;
}

export function createMockClient(scenario: MockScenario = "first", waitMs = 900): SarvamClient {
  const take = scenario === "second" ? "second" : "first";
  let heardSeconds = 0; // how far into the script the pieces so far have come
  const wait = () => new Promise<void>((done) => setTimeout(done, waitMs));

  async function hear() {
    await wait();
    if (scenario === "busy") throw new SarvamError("busy", 503, "mock: busy");
    if (scenario === "no-credits") throw new SarvamError("no-credits", 402, "mock: no credits");
  }

  return {
    async ideaToEnglish() {
      await hear();
      return { english: scenario === "no-speech" ? "" : ROUGH_ENGLISH };
    },
    async transcribeTalk(wav) {
      const from = heardSeconds;
      heardSeconds += wavSeconds(wav) ?? 0;
      const to = heardSeconds;
      await hear();
      if (scenario === "no-speech") return { transcript: "", words: [] };
      const script =
        scenario === "no-english" ? HINDI_TALK : take === "second" ? SECOND_TRY : FIRST_TRY;
      // Like Sarvam, times count from the start of the piece, not the talk.
      const words = layOut(script)
        .filter((word) => word.start >= from && word.start < to)
        .map((word) => ({ ...word, start: word.start - from, end: word.end - from }));
      return { transcript: words.map((w) => w.text).join(" "), words };
    },
    async makeTalk() {
      await wait();
      return TALK;
    },
    async scoreClarity() {
      await wait();
      return { level: take === "second" ? 5 : 4, confidence: 0.82 };
    },
    async coach() {
      await wait();
      return COACHING[take];
    },
    async speak() {
      await wait();
      if (scenario === "no-voice") throw new SarvamError("busy", 503, "mock: no voice");
      // Silence. The mock has no voice, and a fake one would sound like a bug.
      return { audioBase64: silentWav(1).toString("base64"), mime: "audio/wav" };
    },
  };
}

function silentWav(seconds: number): Buffer {
  const rate = 16_000;
  const bytes = rate * 2 * seconds;
  const wav = Buffer.alloc(44 + bytes);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(36 + bytes, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(bytes, 40);
  return wav;
}
