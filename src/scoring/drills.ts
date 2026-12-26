import type { MeasureKey, Score } from "./measures.ts";

export type Drill = { title: string; minutes: number; steps: string[]; why: string };

const DRILLS: Record<MeasureKey, Drill> = {
  fillers: {
    title: "Swap the um for a breath",
    minutes: 5,
    steps: [
      "Say your opening aloud, one sentence at a time.",
      "After each sentence, close your mouth and take one slow breath.",
      "Say the whole opening again and keep those breaths.",
    ],
    why: "An um fills the time while you think. A breath gives you the same time, quietly.",
  },
  pace: {
    title: "Find your walking speed",
    minutes: 5,
    steps: [
      "Walk slowly around the room and say one phrase for every two steps.",
      "Stand still and say the same part again at that speed.",
      "Time yourself saying the whole talk, and aim for just under a minute.",
    ],
    why: "Your feet keep a steadier beat than your nerves do.",
  },
  pauses: {
    title: "Link your three cues",
    minutes: 5,
    steps: [
      "Say your three cues in order until you don't need to look.",
      'Add one linking sentence between each pair, like "That\'s why I want to..."',
      "Say the talk again, and use the link whenever you get stuck.",
    ],
    why: "Long gaps come from not knowing what's next. A link gives you the next step.",
  },
  clarity: {
    title: "Say it in one breath",
    minutes: 5,
    steps: [
      'Finish this sentence aloud: "The one thing I want you to remember is..."',
      "Make it shorter until it fits in one breath.",
      "Start your talk with that sentence, and end with it too.",
    ],
    why: "If you can say your point in one breath, a listener can carry it away.",
  },
};

const KEEP_IT_UP: Drill = {
  title: "Keep it up: make it feel easy",
  minutes: 5,
  steps: [
    "Say your talk once with only the first cue in front of you.",
    "Say it again with no cues at all.",
    "Say it to one real person and ask what they remember.",
  ],
  why: "You're on target. Practising with less help makes it hold up on the day.",
};

export function drillFor(key: MeasureKey, score: Score): Drill {
  return score === 5 ? KEEP_IT_UP : DRILLS[key];
}
