import { randomUUID } from "node:crypto";
import { cleanWord, isHardFiller } from "../scoring/words.ts";
import type { Measure, TalkResult, TalkWord, Word } from "../shared/types.ts";
import type { SarvamClient } from "./sarvam/client.ts";

/**
 * Stands in for the scoring until phase 4 and only runs in mock mode. The numbers are the real
 * ones for the two mock talks, worked out by hand with the rules in the plan.
 */
const SAMPLE = {
  first: { seconds: 53, fillers: [7.9, 2], pace: [109, 4], pauses: [1.1, 2] },
  second: { seconds: 51, fillers: [2.4, 4], pace: [131, 5], pauses: [0, 5] },
} as const;

function markFillers(words: Word[]): TalkWord[] {
  const clean = words.map((w) => cleanWord(w.text));
  return words.map((word, i) => {
    if (isHardFiller(word.text)) return { ...word, filler: "hard" };
    const soft =
      clean[i] === "basically" ||
      (clean[i] === "you" && clean[i + 1] === "know") ||
      (clean[i] === "know" && clean[i - 1] === "you");
    return soft ? { ...word, filler: "soft" } : word;
  });
}

export async function sampleTalk(
  client: SarvamClient,
  take: "first" | "second",
  words: Word[],
  onCoaching: () => void,
): Promise<TalkResult> {
  const sample = SAMPLE[take];
  const transcript = words.map((w) => w.text).join(" ");
  const clean = words.filter((w) => !isHardFiller(w.text)).map((w) => w.text);
  const clarity = await client.scoreClarity(clean.join(" "));
  const measures: Measure[] = [
    {
      key: "fillers",
      value: sample.fillers[0],
      unit: "a minute",
      score: sample.fillers[1],
      target: "1 or fewer a minute",
    },
    {
      key: "pace",
      value: sample.pace[0],
      unit: "words a minute",
      score: sample.pace[1],
      target: "110 to 160 words a minute",
    },
    {
      key: "pauses",
      value: sample.pauses[0],
      unit: "a minute",
      score: sample.pauses[1],
      target: "no gaps of 3 seconds or more inside a sentence",
    },
    {
      key: "clarity",
      value: clarity.level,
      unit: "out of 5",
      score: clarity.level,
      target: "one clear point, easy to repeat",
    },
  ];
  onCoaching();
  const coaching = await client.coach({
    transcript,
    measures,
    weakest: "fillers",
    language: "hi-IN",
  });
  return {
    id: randomUUID(),
    durationSeconds: sample.seconds,
    transcript,
    words: markFillers(words),
    measures,
    coaching,
    drill: {
      title: "Swap the um for a breath",
      minutes: 5,
      steps: [
        "Say your opening aloud, one sentence at a time.",
        "After each sentence, close your mouth and take one slow breath.",
        "Say the whole opening again and keep those breaths.",
      ],
      why: "An um fills the time while you think. A breath gives you the same time, quietly.",
    },
  };
}
