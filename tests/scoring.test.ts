import { describe, expect, it } from "vitest";
import { drillFor } from "../src/scoring/drills.ts";
import {
  measureClarity,
  measureFillers,
  measurePace,
  measurePauses,
  weakestOf,
  type Measure,
} from "../src/scoring/measures.ts";
import { emptySpaces, markFillers, withoutFillers } from "../src/scoring/words.ts";

/** Each word takes 0.3 s. A number is a silence in seconds before the next word. */
function say(...parts: (string | number)[]) {
  let at = 0;
  const words: { text: string; start: number; end: number }[] = [];
  for (const part of parts) {
    if (typeof part === "number") at += part;
    else
      for (const text of part.split(" ")) {
        words.push({ text, start: at, end: at + 0.3 });
        at += 0.3;
      }
  }
  return words;
}

describe("fillers", () => {
  it("finds hard fillers whatever the case and punctuation", () => {
    const words = say("Um, I uh... want HMM a drum and umbrella");
    expect(markFillers(words).filter((w) => w.filler === "hard")).toHaveLength(3);
    expect(withoutFillers(words)).toBe("I want a drum and umbrella");
  });

  it("marks soft fillers and phrases but never scores them", () => {
    const words = say("Basically, you know, I mean it is kind of good and I know you");
    expect(markFillers(words).filter((w) => w.filler === "soft")).toHaveLength(7);
    expect(measureFillers(words, 60)).toMatchObject({ value: 0, score: 5 });
  });

  it.each([
    [1, 5],
    [3, 4],
    [5, 3],
    [8, 2],
    [9, 1],
  ])("scores %i a minute as %i", (count, score) => {
    expect(measureFillers(say(Array(count).fill("um").join(" ")), 60).score).toBe(score);
  });

  it("counts per minute of recording", () => {
    expect(measureFillers(say("um um"), 30).value).toBe(4);
  });
});

describe("empty spaces", () => {
  it("shows a gap of half a second or more inside a sentence, with its length", () => {
    const spaces = emptySpaces(say("a small", 0.88, "phone shop", 0.49, "here"));
    expect(spaces.map((space) => space && Number(space.toFixed(2)))).toEqual([
      null,
      null,
      0.88,
      null,
      null,
    ]);
  });

  it("leaves out the normal rest after a sentence", () => {
    expect(emptySpaces(say("Hello.", 2, "Hi"))).toEqual([null, null]);
  });

  it("never counts one as a filler", () => {
    const words = say("a small", 0.88, "phone shop");
    expect(measureFillers(words, 60).value).toBe(0);
    expect(markFillers(words).some((word) => "filler" in word)).toBe(false);
  });
});

describe("pace", () => {
  const atPace = (perMinute: number) => {
    const words = say(Array(perMinute).fill("word").join(" "));
    words.at(-1)!.end = 60;
    return measurePace(words);
  };

  it.each([
    [110, 5],
    [160, 5],
    [109, 4],
    [165, 4],
    [85, 3],
    [180, 3],
    [70, 2],
    [200, 2],
    [69, 1],
    [201, 1],
  ])("scores %i words a minute as %i", (value, score) => {
    expect(atPace(value)).toMatchObject({ value, score });
  });

  it("leaves out hard fillers", () => {
    expect(measurePace(say("um one two um three four five")).value).toBe(143);
  });

  it("is not measured, rather than 0, under 5 words", () => {
    expect(measurePace(say("um um one two three four"))).toMatchObject({
      value: null,
      score: null,
    });
  });
});

describe("long pauses", () => {
  it("counts a 3 second gap inside a sentence but not after one", () => {
    expect(measurePauses(say("I want", 3, "to stop.", 5, "Then go."), 60).value).toBe(1);
  });

  it("does not count a gap just under 3 seconds", () => {
    expect(measurePauses(say("I want", 2.9, "to stop."), 60)).toMatchObject({
      value: 0,
      score: 5,
    });
  });

  it("counts every long gap, and says so, when there is no punctuation", () => {
    const pauses = measurePauses(say("i want", 3, "to stop", 5, "then go"), 60);
    expect(pauses.value).toBe(2);
    expect(pauses.note).toMatch(/every long gap/);
  });
});

describe("the weakest measure", () => {
  const measures = (...scores: (Measure["score"] | null)[]) =>
    (["fillers", "pace", "pauses", "clarity"] as const).map(
      (key, i) => ({ key, score: scores[i] }) as Measure,
    );

  it("is the lowest score, and ties go in a fixed order", () => {
    expect(weakestOf(measures(4, 3, 2, 5))).toBe("pauses");
    expect(weakestOf(measures(5, 3, 3, 3))).toBe("pace");
  });

  it("is never one that was not measured", () => {
    expect(weakestOf(measures(4, null, 5, null))).toBe("fillers");
    expect(measureClarity(null)).toMatchObject({ value: null, score: null });
  });

  it("gets a keep it up drill only at 5", () => {
    expect(drillFor("pace", 5).title).toMatch(/Keep it up/);
    expect(drillFor("pace", 4).title).not.toMatch(/Keep it up/);
  });
});
