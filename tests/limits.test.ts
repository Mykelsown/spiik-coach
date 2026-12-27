import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/server/app.ts";
import { loadConfig } from "../src/server/config.ts";
import { createLimiter } from "../src/server/limits.ts";
import { encodeWav, SAMPLE_RATE } from "../src/web/audio/wav.ts";

const MINUTE = 60_000;

describe("createLimiter", () => {
  it("lets a visitor back in an hour after their first recording", () => {
    let time = Date.parse("2026-12-28T09:00:00Z");
    const limiter = createLimiter({ talksPerHour: 2, dailyTalkLimit: 100 }, () => time);
    expect(limiter.take("a")).toBeNull();
    time += 30 * MINUTE;
    expect(limiter.take("a")).toBeNull();
    expect(limiter.take("a")).toBe("limit");
    expect(limiter.take("b")).toBeNull();
    time += 30 * MINUTE;
    expect(limiter.take("a")).toBeNull();
    expect(limiter.take("a")).toBe("limit");
  });

  it("stops everyone at the daily limit and starts again the next day", () => {
    let time = Date.parse("2026-12-28T23:50:00Z");
    const limiter = createLimiter({ talksPerHour: 5, dailyTalkLimit: 2 }, () => time);
    expect(["a", "b", "c"].map((visitor) => limiter.take(visitor))).toEqual([
      null,
      null,
      "daily-limit",
    ]);
    time += 15 * MINUTE;
    expect(limiter.take("c")).toBeNull();
  });

  it("can take a count back", () => {
    const limiter = createLimiter({ talksPerHour: 1, dailyTalkLimit: 1 });
    limiter.take("a");
    limiter.giveBack("a");
    expect(limiter.take("a")).toBeNull();
  });
});

describe("the limits on the server", () => {
  let close = () => {};
  afterEach(() => close());

  async function start(env: Record<string, string>) {
    const server = createApp(loadConfig(env), 0).listen(0);
    await new Promise((done) => server.once("listening", done));
    close = () => server.close();
    const { port } = server.address() as AddressInfo;
    return async (headers: Record<string, string> = {}, path = "idea", language = "hi-IN") => {
      const form = new FormData();
      form.append("language", language);
      form.append("starts", "[0]");
      form.append("audio", encodeWav(new Float32Array(SAMPLE_RATE * 20)), "a.wav");
      const res = await fetch(`http://localhost:${port}/api/${path}`, {
        method: "POST",
        body: form,
        headers,
      });
      const last = JSON.parse((await res.text()).trim().split("\n").at(-1)!);
      return last.error ?? "ok";
    };
  }

  it("uses the address the host vouches for, not one the visitor can write", async () => {
    const send = await start({ TALKS_PER_HOUR: "1", VISITOR_HEADER: "CF-Connecting-IP" });
    expect(await send({ "CF-Connecting-IP": "1.1.1.1" })).toBe("ok");
    expect(await send({ "CF-Connecting-IP": "1.1.1.1", "X-Forwarded-For": "9.9.9.9" })).toBe(
      "limit",
    );
    expect(await send({ "CF-Connecting-IP": "2.2.2.2" })).toBe("ok");
  });

  it("counts ideas and talks apart", async () => {
    const send = await start({ TALKS_PER_HOUR: "1" });
    expect([await send(), await send({}, "talk"), await send({}, "talk")]).toEqual([
      "ok",
      "ok",
      "limit",
    ]);
  });

  it("does not count a refused upload or a failure on Sarvam's side", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const send = await start({ TALKS_PER_HOUR: "1" });
    expect(await send({}, "idea", "xx")).toBe("problem");
    expect(await send({ "X-Mock-Scenario": "busy" })).toBe("busy");
    expect(await send()).toBe("ok");
    expect(await send()).toBe("limit");
  });
});
