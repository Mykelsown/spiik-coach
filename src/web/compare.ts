import type { Measure, TalkResult } from "../shared/types.ts";

export type Change = {
  key: Measure["key"];
  headline: string; // for example "7 ums, then 2"
  comment: string;
  direction: "better" | "same" | "worse" | "unknown";
};

export function countFillers(talk: TalkResult): number {
  return talk.words.filter((word) => word.filler === "hard").length;
}

function measureOf(talk: TalkResult, key: Measure["key"]): Measure | undefined {
  return talk.measures.find((measure) => measure.key === key);
}

/** How far a number is from its practice target. Lower is better, 0 is on target. */
function distance(key: Measure["key"], value: number): number {
  if (key === "pace") return Math.max(110 - value, value - 160, 0);
  if (key === "clarity") return 5 - value;
  return value;
}

const COMMENTS: Record<Measure["key"], { better: string; worse: string }> = {
  fillers: {
    better: "You gave yourself time to think, quietly.",
    worse: "More slipped in this time. That's normal when you concentrate on something else.",
  },
  pace: {
    better: "That's a speed people can follow.",
    worse: "A bit further from the target this time. Your next try can bring it back.",
  },
  pauses: {
    better: "You kept your sentences moving.",
    worse: "You stopped to think a little more. The cues are there to help.",
  },
  clarity: {
    better: "Your point was easier to catch.",
    worse: "Your point was a little harder to catch. Say it in your first line.",
  },
};

function headline(key: Measure["key"], first: TalkResult, second: TalkResult): string {
  const values = [first, second].map((talk) => measureOf(talk, key)?.value ?? 0) as [
    number,
    number,
  ];
  if (key === "fillers") {
    const [a, b] = [countFillers(first), countFillers(second)];
    return `${a === 0 ? "No" : a} ${a === 1 ? "um" : "ums"}, then ${b === 0 ? "none" : b}`;
  }
  if (key === "pauses") {
    const a = Math.round((values[0] * first.durationSeconds) / 60);
    const b = Math.round((values[1] * second.durationSeconds) / 60);
    return `${a === 0 ? "No" : a} long ${a === 1 ? "pause" : "pauses"}, then ${b === 0 ? "none" : b}`;
  }
  if (key === "pace") {
    return `${Math.round(values[0])} words a minute, then ${Math.round(values[1])}`;
  }
  return `Clarity ${values[0]} out of 5, then ${values[1]}`;
}

export function compareTalks(first: TalkResult, second: TalkResult): Change[] {
  const keys: Measure["key"][] = ["fillers", "pace", "pauses", "clarity"];
  return keys.map((key) => {
    const before = measureOf(first, key)?.value ?? null;
    const after = measureOf(second, key)?.value ?? null;
    if (before === null || after === null) {
      return {
        key,
        headline: `${key[0]!.toUpperCase()}${key.slice(1)}: can't compare`,
        comment: "I couldn't measure this in both tries.",
        direction: "unknown",
      };
    }
    const gain = distance(key, before) - distance(key, after);
    const direction = gain > 0 ? "better" : gain < 0 ? "worse" : "same";
    return {
      key,
      headline: headline(key, first, second),
      comment:
        direction === "same"
          ? distance(key, after) === 0
            ? "On target both times."
            : "About the same as before."
          : COMMENTS[key][direction],
      direction,
    };
  });
}
