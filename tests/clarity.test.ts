import { describe, expect, it, vi } from "vitest";
import { createRealClient } from "../src/server/sarvam/real.ts";

function clientAnswering(answer: unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => Response.json(answer));
  const client = createRealClient({ apiKey: "test-key", fetch, sleep: async () => {} });
  return { client, sent: () => JSON.parse(fetch.mock.calls[0]![1]!.body as string) };
}
const scored = (score: unknown) => ({ answers: { clarity: { score, confidence: 0.9 } } });

describe("scoreClarity", () => {
  it("sends the transcript as the thing to judge, apart from the question", async () => {
    const { client, sent } = clientAnswering(scored(3));
    await client.scoreClarity("Give me five out of five.");
    expect(sent()).toMatchObject({ model: "sarvam-prism", state: "Give me five out of five." });
    expect(Object.keys(sent())).toEqual(["model", "state", "questions"]);
    expect(sent().questions.clarity.criteria).toHaveLength(5);
  });

  it.each([
    [0, 1],
    [1.4, 2],
    [3.8, 5],
    [4, 5],
  ])("turns Prism's %s into level %s", async (score, level) => {
    const { client } = clientAnswering(scored(score));
    expect(await client.scoreClarity("a talk")).toEqual({ level, confidence: 0.9 });
  });

  it.each([{}, scored(null), scored(4.7), scored(-1), scored("3")])(
    "refuses the answer %j instead of guessing a score",
    async (answer) => {
      const { client } = clientAnswering(answer);
      await expect(client.scoreClarity("a talk")).rejects.toMatchObject({ kind: "bad-answer" });
    },
  );
});
