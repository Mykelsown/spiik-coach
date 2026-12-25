// Does Saaras keep my ums? Usage: npm run probe:fillers -- recordings/fillers.wav
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { isHardFiller } from "../src/scoring/words.ts";
import { sarvamPost } from "../src/server/sarvam/http.ts";
import { realCallOptions, speechForm } from "./probe-common.ts";

type Answer = {
  transcript: string;
  language_code?: string;
  words?: { text: string; start: number; end: number }[];
};

const file = process.argv[2] ?? "recordings/fillers.wav";
if (!existsSync(file)) {
  console.error(`I could not find ${file}. Record about 20 seconds with exactly five ums and uhs.`);
  process.exit(1);
}
const options = realCallOptions();

// The same format the browser will send: 16 kHz, mono, 16-bit WAV.
const wav = new Uint8Array(
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-i", file, "-t", "25", "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le"].concat(
      ["-f", "wav", "-"],
    ),
    { maxBuffer: 10_000_000 },
  ),
);

async function probe(language: string): Promise<number> {
  const fields = {
    model: "saaras:v4",
    mode: "verbatim",
    language_code: language,
    timestamp_granularity: "word",
  };
  const answer = (await sarvamPost(
    "/speech-to-text",
    () => speechForm(wav, fields),
    options,
  )) as Answer;
  const words = answer.words ?? [];
  const fillers = words.filter((w) => isHardFiller(w.text));

  console.log(`\nlanguage_code ${language} (heard as ${answer.language_code ?? "not given"})`);
  console.log(`fields in the answer: ${Object.keys(answer).join(", ")}`);
  console.log(answer.transcript);
  for (const w of words) {
    const mark = isHardFiller(w.text) ? "  <- filler" : "";
    console.log(
      `${w.start.toFixed(2).padStart(6)} ${w.end.toFixed(2).padStart(6)}  ${w.text}${mark}`,
    );
  }
  console.log(`hard fillers found: ${fillers.length}`);
  return fillers.length;
}

if ((await probe("en-IN")) < 4) {
  console.log("\nFewer than 4 fillers came back, so I am trying unknown as well.");
  await probe("unknown");
}
