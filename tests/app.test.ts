import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/server/app.ts";
import { loadConfig } from "../src/server/config.ts";
import { encodeWav, SAMPLE_RATE } from "../src/web/audio/wav.ts";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createApp(loadConfig({ TALKS_PER_HOUR: "100" }), 0).listen(0);
  await new Promise((done) => server.once("listening", done));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

const silence = (seconds: number) => encodeWav(new Float32Array(seconds * SAMPLE_RATE));

type Options = { scenario?: string; language?: string; pieces?: number[]; starts?: number[] };

async function post(path: string, options: Options = {}) {
  const { scenario = "first", language = "hi-IN" } = options;
  const pieces = options.pieces ?? (path === "/api/idea" ? [20] : [22, 23, 8]);
  const starts =
    options.starts ?? pieces.map((_, i) => pieces.slice(0, i).reduce((a, b) => a + b, 0));
  const form = new FormData();
  form.append("language", language);
  if (path === "/api/talk") form.append("starts", JSON.stringify(starts));
  for (const seconds of pieces) form.append("audio", silence(seconds), "piece.wav");
  const res = await fetch(base + path, {
    method: "POST",
    body: form,
    headers: { "X-Mock-Scenario": scenario },
  });
  const lines = (await res.text()).trim().split("\n");
  return { status: res.status, lines: lines.map((line) => JSON.parse(line)) };
}

describe("the server in mock mode", () => {
  it("says which mode it is in and nothing about the key", async () => {
    const res = await fetch(`${base}/api/health`);
    expect(await res.json()).toEqual({ ok: true, mode: "mock" });
  });

  it("turns an idea into a talk that fits in a minute", async () => {
    const { lines } = await post("/api/idea");
    expect(lines.slice(0, 2)).toEqual([{ step: "listening" }, { step: "writing" }]);
    const { talk } = lines[2].result;
    const count = `${talk.opening} ${talk.middle} ${talk.close}`.split(" ").length;
    expect(count).toBeGreaterThanOrEqual(80);
    expect(count).toBeLessThanOrEqual(110);
  });

  it("scores a talk sent in three pieces with the numbers I worked out by hand", async () => {
    const { lines } = await post("/api/talk");
    expect(lines.map((l) => l.step).slice(0, 3)).toEqual(["listening", "measuring", "coaching"]);
    const { result } = lines[3];
    expect(result.durationSeconds).toBe(53);
    expect(result.words.filter((w: { filler?: string }) => w.filler === "hard")).toHaveLength(7);
    // 7 fillers in 53 s, 93 other words in 51 s, and one 3 second gap in 53 s.
    expect(result.measures.map((m: { value: number }) => m.value)).toEqual([7.9, 109, 1.1, 4]);
    expect(result.drill.title).toBe("Swap the um for a breath");
  });

  it("has fewer fillers on the second try", async () => {
    const { lines } = await post("/api/talk", { scenario: "second" });
    expect(lines[3].result.measures[0].value).toBe(2.3);
  });

  it.each(["busy", "no-credits", "no-speech", "no-english"])("can pretend: %s", async (code) => {
    const { lines } = await post("/api/talk", { scenario: code });
    expect(lines.at(-1)).toEqual({ error: code });
  });

  it("refuses a language it does not support", async () => {
    expect((await post("/api/idea", { language: "xx-XX" })).status).toBe(400);
  });

  it("takes an idea over 25 seconds, which the page sends in two pieces", async () => {
    const { status, lines } = await post("/api/idea", { pieces: [22, 7] });
    expect(status).toBe(200);
    expect(lines.at(-1)).toHaveProperty("result");
  });

  it("checks lengths itself, because anyone can skip the page", async () => {
    expect((await post("/api/idea", { pieces: [31] })).status).toBe(400);
    expect((await post("/api/idea", { pieces: [20, 11] })).status).toBe(400);
    expect((await post("/api/talk", { pieces: [26] })).status).toBe(400);
    expect((await post("/api/talk", { pieces: [25, 25, 11] })).status).toBe(400);
  });

  it("refuses pieces whose start times do not add up", async () => {
    expect((await post("/api/talk", { pieces: [20, 20], starts: [0, 0] })).status).toBe(400);
  });

  it("reads a tip aloud by its talk's id, and nothing else", async () => {
    const { lines } = await post("/api/talk");
    const res = await fetch(`${base}/api/talk/${lines.at(-1).result.id}/tip-audio`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/wav");
    expect((await res.arrayBuffer()).byteLength).toBeGreaterThan(44);
    expect((await fetch(`${base}/api/talk/made-up/tip-audio?text=hello`)).status).toBe(404);
  });

  it("says so when the voice fails", async () => {
    const { lines } = await post("/api/talk");
    const res = await fetch(`${base}/api/talk/${lines.at(-1).result.id}/tip-audio`, {
      headers: { "X-Mock-Scenario": "no-voice" },
    });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({ error: "busy" });
  });
});
