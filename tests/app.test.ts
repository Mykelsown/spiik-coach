import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/server/app.ts";
import { loadConfig } from "../src/server/config.ts";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createApp(loadConfig({}), 0).listen(0);
  await new Promise((done) => server.once("listening", done));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => server.close());

async function post(path: string, scenario = "first", language = "hi-IN") {
  const form = new FormData();
  form.append("language", language);
  form.append("audio", new Blob(["not checked yet"]), "piece.wav");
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

  it("returns a full result, with fewer fillers on the second try", async () => {
    const count = async (scenario: string) => {
      const { lines } = await post("/api/talk", scenario);
      expect(lines.map((l) => l.step).slice(0, 3)).toEqual(["listening", "measuring", "coaching"]);
      const { result } = lines[3];
      expect(result.measures).toHaveLength(4);
      return result.words.filter((w: { filler?: string }) => w.filler === "hard").length;
    };
    expect(await count("first")).toBe(7);
    expect(await count("second")).toBe(2);
  });

  it.each(["busy", "no-credits", "no-speech", "no-english"])("can pretend: %s", async (code) => {
    const { lines } = await post("/api/talk", code);
    expect(lines.at(-1)).toEqual({ error: code });
  });

  it("refuses a language it does not support", async () => {
    expect((await post("/api/idea", "first", "xx-XX")).status).toBe(400);
  });
});
