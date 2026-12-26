// Does meaning survive English -> Hindi speech -> English? Usage: npm run probe:hindi
import { sarvamPost } from "../src/server/sarvam/http.ts";
import { realCallOptions, speechForm } from "./probe-common.ts";

const SENTENCES = [
  "I want to open a small shop that repairs phones near my college.",
  "My grandmother taught me to cook, and now I sell lunch to twelve offices.",
  "Our village has a good school, but the bus comes only twice a day.",
  "I left my job last year because I wanted to learn how to write software.",
  "If farmers could see tomorrow's prices today, they would lose less money.",
];

const options = realCallOptions();

async function toHindi(english: string): Promise<string> {
  const answer = (await sarvamPost(
    "/v2/chat/completions",
    () => ({
      model: "sarvam-105b",
      reasoning_effort: "low",
      max_tokens: 3000,
      messages: [
        {
          role: "system",
          content:
            "Translate into simple spoken Hindi in Devanagari. Reply with the Hindi sentence only.",
        },
        { role: "user", content: english },
      ],
    }),
    options,
  )) as { choices: { finish_reason: string; message: { content: string } }[] };
  const choice = answer.choices[0];
  if (!choice?.message.content || choice.finish_reason === "length") {
    throw new Error(`105B gave no usable answer (${choice?.finish_reason ?? "no choice"})`);
  }
  return choice.message.content.trim();
}

async function roundTrip(english: string) {
  const hindi = await toHindi(english);
  const spoken = (await sarvamPost(
    "/text-to-speech",
    () => ({
      text: hindi,
      language_code: "hi-IN",
      model: "bulbul:v4-flash",
      speaker: "roopa_hi_companion",
      output_audio_codec: "wav",
      speech_sample_rate: 16000,
    }),
    options,
  )) as { audios: string[] };
  const wav = new Uint8Array(Buffer.from(spoken.audios[0] ?? "", "base64"));
  const heard = (await sarvamPost(
    "/speech-to-text",
    () => speechForm(wav, { model: "saaras:v4", mode: "translate", language_code: "hi-IN" }),
    options,
  )) as { transcript: string };
  return { hindi, after: heard.transcript };
}

// Two at a time, because five voice downloads at once time out on a slow connection.
const results: PromiseSettledResult<Awaited<ReturnType<typeof roundTrip>>>[] = [];
for (let i = 0; i < SENTENCES.length; i += 2) {
  results.push(...(await Promise.allSettled(SENTENCES.slice(i, i + 2).map(roundTrip))));
}
results.forEach((result, i) => {
  console.log(`\n${i + 1}. before: ${SENTENCES[i]}`);
  if (result.status === "fulfilled") {
    console.log(`   hindi:  ${result.value.hindi}`);
    console.log(`   after:  ${result.value.after}`);
  } else {
    console.log(`   failed: ${String(result.reason)}`);
    process.exitCode = 1;
  }
});
