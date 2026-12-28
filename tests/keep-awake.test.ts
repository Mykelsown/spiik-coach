import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keepAwake } from "../src/server/keep-awake.ts";

const MINUTE = 60_000;
const publicUrl = "https://spiik.example";
const inAnHour = () => new Date(Date.now() + 60 * MINUTE);

function setUp() {
  const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response("{}"));
  return { fetch };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("keepAwake", () => {
  it("asks for its own health page every 10 minutes, well inside Render's 15", async () => {
    const { fetch } = setUp();
    keepAwake({ publicUrl, keepAwakeUntil: inAnHour() }, { fetch });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(String(fetch.mock.calls[0]![0])).toBe("https://spiik.example/api/health");
  });

  it("stops at the end date", async () => {
    const { fetch } = setUp();
    keepAwake({ publicUrl, keepAwakeUntil: inAnHour() }, { fetch });
    await vi.advanceTimersByTimeAsync(180 * MINUTE);
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it("carries on after a ping that failed", async () => {
    const { fetch } = setUp();
    fetch.mockRejectedValueOnce(new Error("no answer"));
    keepAwake({ publicUrl, keepAwakeUntil: inAnHour() }, { fetch });
    await vi.advanceTimersByTimeAsync(20 * MINUTE);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("does nothing on my own computer, or once the date has passed", async () => {
    const { fetch } = setUp();
    keepAwake({ publicUrl: null, keepAwakeUntil: inAnHour() }, { fetch });
    keepAwake({ publicUrl, keepAwakeUntil: null }, { fetch });
    keepAwake({ publicUrl, keepAwakeUntil: new Date(Date.now() - 1) }, { fetch });
    await vi.advanceTimersByTimeAsync(60 * MINUTE);
    expect(fetch).not.toHaveBeenCalled();
  });
});
