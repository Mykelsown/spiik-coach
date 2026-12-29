import { describe, expect, it } from "vitest";
import { fromIdea, keepWhatWasSaid } from "../src/server/sarvam/said.ts";

const idea = "My uncle has a tomato farm. I want to sell to hotels, not the market.";

describe("what the speaker said", () => {
  it.each([
    "I want to talk about my uncle's farm.",
    "He grows tomatoes there.",
    "I would like to be selling to a hotel.",
  ])("keeps: %s", (sentence) => expect(fromIdea(sentence, idea)).toBe(true));

  it.each([
    "I am glad to be here.",
    "Thank you for listening.",
    "Good morning.",
    "This will help him earn more money.",
  ])("drops: %s", (sentence) => expect(fromIdea(sentence, idea)).toBe(false));

  it("keeps a greeting that they did say", () => {
    expect(keepWhatWasSaid("Good morning. I have a farm.", `Good morning. ${idea}`)).toBe(
      "Good morning. I have a farm.",
    );
  });
});
