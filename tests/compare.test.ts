import { describe, expect, it } from "vitest";
import type { TalkResult } from "../src/shared/types.ts";
import { compareTalks } from "../src/web/compare.ts";

function talk(ums: number, pace: number | null, pausesPerMinute: number, clarity: number) {
  return {
    durationSeconds: 60,
    words: Array.from({ length: ums }, () => ({ text: "um", start: 0, end: 1, filler: "hard" })),
    measures: [
      { key: "fillers", value: ums },
      { key: "pace", value: pace },
      { key: "pauses", value: pausesPerMinute },
      { key: "clarity", value: clarity },
    ],
  } as unknown as TalkResult;
}
const summary = (a: TalkResult, b: TalkResult) =>
  compareTalks(a, b).map((c) => [c.headline, c.direction]);

describe("compareTalks", () => {
  it("says what got better in plain words", () => {
    expect(summary(talk(7, 100, 1, 4), talk(2, 131, 0, 5))).toEqual([
      ["7 ums, then 2", "better"],
      ["100 words a minute, then 131", "better"],
      ["1 long pause, then none", "better"],
      ["Clarity 4 out of 5, then 5", "better"],
    ]);
  });

  it("does not hide a number that got worse", () => {
    expect(summary(talk(0, 150, 0, 5), talk(1, 175, 2, 3)).map(([, d]) => d)).toEqual([
      "worse",
      "worse",
      "worse",
      "worse",
    ]);
  });

  it("treats two speeds inside the target as equal", () => {
    expect(compareTalks(talk(0, 115, 0, 5), talk(0, 155, 0, 5))[1]).toMatchObject({
      direction: "same",
      comment: "On target both times.",
    });
  });

  it("does not compare something that was not measured", () => {
    expect(compareTalks(talk(0, null, 0, 5), talk(0, 120, 0, 5))[1]?.direction).toBe("unknown");
  });
});
