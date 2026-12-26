import { describe, expect, it, vi } from "vitest";
import { retryAfterMs, sarvamPost, SarvamError } from "../src/server/sarvam/http.ts";

function setup(...answers: (Response | Error)[]) {
  const fetch = vi.fn(async () => {
    const next = answers.shift();
    if (!next || next instanceof Error) throw next ?? new Error("no more answers");
    return next;
  });
  const sleep = vi.fn(async () => {});
  const send = () => sarvamPost("/x", () => ({ a: 1 }), { apiKey: "test-key", fetch, sleep });
  return { fetch, sleep, send };
}
const status = (code: number, headers = {}) => new Response("{}", { status: code, headers });

describe("sarvamPost", () => {
  it("tries again when Sarvam is busy, with growing waits", async () => {
    const { send, sleep } = setup(status(503), new Error("dropped"), Response.json({ ok: 1 }));
    await expect(send()).resolves.toEqual({ ok: 1 });
    expect(sleep.mock.calls).toEqual([[1000], [2000]]);
  });

  it("tries again when the connection drops halfway through an answer", async () => {
    const half = new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('{"audios":["'));
        controller.error(new Error("dropped"));
      },
    });
    const { send } = setup(new Response(half), Response.json({ ok: 1 }));
    await expect(send()).resolves.toEqual({ ok: 1 });
  });

  it("does not retry a whole answer that is not JSON", async () => {
    const { send, fetch } = setup(new Response("<html>"));
    await expect(send()).rejects.toMatchObject({ kind: "bad-answer" });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("follows Retry-After", async () => {
    const { send, sleep } = setup(status(429, { "Retry-After": "3" }), Response.json({}));
    await send();
    expect(sleep).toHaveBeenCalledWith(3000);
  });

  it("gives up after 3 retries", async () => {
    const { send, fetch } = setup(status(500), status(500), status(500), status(500));
    await expect(send()).rejects.toMatchObject({ kind: "busy", status: 500 });
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it.each([
    [400, "bad-request"],
    [422, "bad-request"],
    [402, "no-credits"],
    [403, "bad-key"],
  ])("does not retry a %i", async (code, kind) => {
    const { send, fetch } = setup(status(code));
    await expect(send()).rejects.toMatchObject({ kind });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("keeps the message Sarvam sends out of the error, in case it repeats a transcript", async () => {
    const body = { error: { code: "invalid_request", message: "my private words" } };
    const { send } = setup(Response.json(body, { status: 400 }));
    const error = await send().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(SarvamError);
    expect((error as Error).message).toBe("/x failed: 400 (invalid_request)");
  });
});

describe("retryAfterMs", () => {
  it("reads seconds and dates, and never waits longer than 15 seconds", () => {
    const now = Date.parse("2026-12-25T10:00:00Z");
    expect(retryAfterMs("2", now)).toBe(2000);
    expect(retryAfterMs("Fri, 25 Dec 2026 10:00:05 GMT", now)).toBe(5000);
    expect(retryAfterMs("600", now)).toBe(15_000);
    expect(retryAfterMs("soon", now)).toBeNull();
  });
});
