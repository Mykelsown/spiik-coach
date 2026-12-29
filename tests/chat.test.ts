import { describe, expect, it, vi } from "vitest";
import { measureClarity, measureFillers, measurePace } from "../src/scoring/measures.ts";
import { createRealClient } from "../src/server/sarvam/real.ts";
import type { CoachInput } from "../src/shared/types.ts";

const talk = {
  title: "A shop near my college",
  opening: "I want to open a shop.",
  middle: "It will repair phones.",
  close: "Come and see it.",
  cues: ["Open a shop", "Repair broken phones", "Come and see"],
};
// Long enough to go to the model, and it holds everything that the talk above says.
const idea =
  "I want to open a shop near my college. The shop will repair phones that are broken. Students can come and see it.";
const coaching = {
  strengthEnglish: "You said your point first.",
  strengthLocal: "आपने अपनी बात पहले कही।",
  tipEnglish: "Take a breath instead of an um.",
  tipLocal: "“um” की जगह एक साँस लीजिए।",
};
const said = (content: unknown, finish_reason = "stop") =>
  Response.json({
    choices: [{ finish_reason, message: { content: JSON.stringify(content) } }],
  });

function clientAnswering(...answers: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => answers.shift()!);
  const client = createRealClient({ apiKey: "test-key", fetch, sleep: async () => {} });
  const sent = () => JSON.parse(fetch.mock.calls[0]![1]!.body as string);
  return { client, fetch, sent };
}

const times = (count: number, gap: number) =>
  Array.from({ length: count }, (_, i) => ({ text: "word", start: i * gap, end: i * gap + 0.1 }));
const coachInput: CoachInput = {
  transcript: "I want a shop.",
  measures: [measureFillers(times(20, 1), 60), measurePace(times(20, 1)), measureClarity(null)],
  weakest: "pace",
  language: "hi-IN",
};

describe("makeTalk", () => {
  it("sends the idea as data and asks for a fixed shape", async () => {
    const { client, sent } = clientAnswering(said(talk));
    expect(await client.makeTalk(idea)).toEqual(talk);
    const { messages, response_format, model } = sent();
    expect(model).toBe("sarvam-105b");
    expect(messages[0].content).not.toContain(idea);
    expect(JSON.parse(messages[1].content)).toEqual({ mostWords: 45, idea });
    expect(response_format.json_schema.strict).toBe(true);
  });

  it.each([
    ["an answer that was cut off", said(talk, "length")],
    ["no opening", said({ ...talk, opening: "" })],
    ["two cues", said({ ...talk, cues: talk.cues.slice(1) })],
    ["a talk too long for a minute", said({ ...talk, middle: "word ".repeat(140) })],
  ])("asks once more after %s", async (_name, wrong) => {
    const { client, fetch } = clientAnswering(wrong, said(talk));
    expect(await client.makeTalk(idea)).toEqual(talk);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("refuses a talk much longer than the idea, which must have something made up in it", async () => {
    const padded = { ...talk, middle: "It will repair phones. ".repeat(10) };
    const { client, fetch } = clientAnswering(said(padded), said(talk));
    expect(await client.makeTalk(idea)).toEqual(talk);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("adds nothing to a short idea, and doesn't ask the model", async () => {
    const { client, fetch } = clientAnswering();
    expect(await client.makeTalk("Hello, my name is Michael.")).toEqual({
      title: "Your talk",
      opening: "Hello, my name is Michael.",
      middle: "",
      close: "",
      cues: ["Hello, my name is Michael", "", ""],
    });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("drops the lines that the speaker never said, and any repeat", async () => {
    const { client } = clientAnswering(
      said({
        ...talk,
        middle: "It will repair phones. I am glad to be here.",
        close: "Thank you for listening.",
      }),
      said({ ...talk, close: talk.opening }),
    );
    expect(await client.makeTalk(idea)).toMatchObject({
      middle: "It will repair phones.",
      close: "",
      cues: ["Open a shop", "Repair broken phones", ""],
    });
    expect((await client.makeTalk(idea)).close).toBe("");
  });

  it("puts the speaker's name back when the model leaves it out, and only then", async () => {
    const named = `Hello, my name is Michael and ${idea}`;
    const own = { ...talk, opening: "Hello, I am Michael. I want to open a shop." };
    const { client } = clientAnswering(said(talk), said(own));
    expect((await client.makeTalk(named)).opening).toBe(
      "Hello, my name is Michael. I want to open a shop.",
    );
    expect((await client.makeTalk(named)).opening).toBe(own.opening);
  });

  it("falls back to the speaker's own words after three wrong answers", async () => {
    const { client, fetch } = clientAnswering(...[1, 2, 3].map(() => said({ title: "wrong" })));
    expect(await client.makeTalk(idea)).toMatchObject({
      opening: "I want to open a shop near my college.",
      middle: "The shop will repair phones that are broken.",
      close: "Students can come and see it.",
    });
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("still says so when Sarvam is out of credits", async () => {
    const { client } = clientAnswering(new Response("{}", { status: 402 }));
    await expect(client.makeTalk(idea)).rejects.toMatchObject({ kind: "no-credits" });
  });
});

describe("coach", () => {
  it("tells the model what my code measured, and only about the weakest measure", async () => {
    const { client, sent } = clientAnswering(said(coaching));
    expect(await client.coach(coachInput)).toEqual(coaching);
    expect(JSON.parse(sent().messages[1].content)).toEqual({
      transcript: "I want a shop.",
      wentWell: ["They used very few filler sounds. Few is good."],
      tipAbout: "speaking speed",
      finding: "They spoke too slowly.",
      advice: "Say each sentence in one go, from its first word to its last, without stopping.",
    });
  });

  it.each(["Saans lijiye", "छोटे pauses लीजिए।"])("refuses the Hindi tip %s", async (tipLocal) => {
    const wrong = { ...coaching, tipLocal };
    const { client, fetch } = clientAnswering(said(wrong), said(coaching));
    expect(await client.coach(coachInput)).toEqual(coaching);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("takes dashes out of the text", async () => {
    const { client } = clientAnswering(said({ ...coaching, tipEnglish: "Stop \u2014 breathe." }));
    expect((await client.coach(coachInput)).tipEnglish).toBe("Stop, breathe.");
  });
});
