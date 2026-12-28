import { describe, expect, it, vi } from "vitest";
import { createRealClient } from "../src/server/sarvam/real.ts";
import { scoreTalk } from "../src/server/talk.ts";

function clientAnswering(...answers: Response[]) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => answers.shift()!);
  const client = createRealClient({ apiKey: "test-key", fetch, sleep: async () => {} });
  const sent = (i = 0) => {
    const { body } = fetch.mock.calls[i]![1]!;
    return Object.fromEntries([...(body as FormData)].filter(([name]) => name !== "file"));
  };
  return { client, fetch, sent };
}
const wav = Buffer.from("audio");
const heard = (transcript: string, words: unknown[]) => Response.json({ transcript, words });
const word = (text: string, start: number) => ({ text, start, end: start + 0.3 });

describe("the real Saaras calls", () => {
  it("asks for a translation, with no word times", async () => {
    const { client, sent } = clientAnswering(Response.json({ transcript: " I want a shop. " }));
    expect(await client.ideaToEnglish(wav, "hi-IN")).toEqual({ english: "I want a shop." });
    expect(sent()).toEqual({ model: "saaras:v4", mode: "translate", language_code: "hi-IN" });
  });

  it("asks for every word as spoken, with word times", async () => {
    const { client, sent } = clientAnswering(heard("Um, hello", [word("Um", 0), word("hello", 1)]));
    expect((await client.transcribeTalk(wav)).words).toHaveLength(2);
    expect(sent()).toEqual({
      model: "saaras:v4",
      mode: "verbatim",
      language_code: "en-IN",
      timestamp_granularity: "word",
    });
  });

  it("accepts a silent piece but not words without times", async () => {
    const { client } = clientAnswering(
      Response.json({ transcript: "" }),
      Response.json({ transcript: "hello there" }),
    );
    expect((await client.transcribeTalk(wav)).words).toEqual([]);
    await expect(client.transcribeTalk(wav)).rejects.toMatchObject({ kind: "bad-answer" });
  });
});

describe("the real Bulbul call", () => {
  it("sends the tip with the model and the voice, and returns the mp3", async () => {
    const { client, fetch } = clientAnswering(Response.json({ audios: ["bXAz"] }));
    expect(await client.speak("नमस्ते", "hi-IN")).toEqual({
      audioBase64: "bXAz",
      mime: "audio/mpeg",
    });
    expect(JSON.parse(String(fetch.mock.calls[0]![1]!.body))).toEqual({
      text: "नमस्ते",
      language_code: "hi-IN",
      model: "bulbul:v4-flash",
      speaker: "roopa_hi_companion",
      output_audio_codec: "mp3",
      speech_sample_rate: 24000,
    });
  });

  it("does not accept an answer with no audio", async () => {
    const { client } = clientAnswering(Response.json({ audios: [] }));
    await expect(client.speak("नमस्ते", "hi-IN")).rejects.toMatchObject({ kind: "bad-answer" });
  });
});

describe("scoreTalk", () => {
  const pieces = [
    { wav, start: 0, seconds: 20 },
    { wav, start: 20, seconds: 10 },
  ];

  it("still shows the counted measures when clarity and coaching are missing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { client } = clientAnswering(
      heard("I want um", [word("I", 0.5), word("want", 1), word("um", 19)]),
      heard("to start now.", [word("to", 0.5), word("start", 4), word("now.", 5)]),
      new Response("{}", { status: 400 }),
    );
    const result = await scoreTalk(client, pieces, "hi-IN", () => {});
    expect(result.coaching).toBeNull();
    // 1 um in 30 s. Gaps: "want" to "um", then "to" to "start". The cut itself adds none.
    expect(result.measures.map((m) => m.value)).toEqual([2, 12, 4, null]);
  });

  it("fails the whole talk when one piece fails after its retries", async () => {
    const busy = () => new Response("{}", { status: 503 });
    const { client } = clientAnswering(
      heard("Hello", [word("Hello", 0)]),
      ...[1, 2, 3, 4].map(busy),
    );
    await expect(scoreTalk(client, pieces, "hi-IN", () => {})).rejects.toMatchObject({
      kind: "busy",
    });
  });
});
