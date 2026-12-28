import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/server/config.ts";

describe("loadConfig", () => {
  it("starts in mock mode with no settings at all", () => {
    expect(loadConfig({})).toEqual({
      mode: "mock",
      apiKey: null,
      port: 3000,
      talksPerHour: 5,
      dailyTalkLimit: 200,
      visitorHeader: null,
      publicUrl: null,
      keepAwakeUntil: null,
    });
  });

  it("refuses real mode without a key", () => {
    expect(() => loadConfig({ SARVAM_MODE: "real", SARVAM_API_KEY: " " })).toThrow(
      /SARVAM_API_KEY/,
    );
  });

  it("refuses an unknown mode and a limit that is not a whole number", () => {
    expect(() => loadConfig({ SARVAM_MODE: "live" })).toThrow(/mock or real/);
    expect(() => loadConfig({ TALKS_PER_HOUR: "0" })).toThrow(/TALKS_PER_HOUR/);
    expect(() => loadConfig({ KEEP_AWAKE_UNTIL: "soon" })).toThrow(/KEEP_AWAKE_UNTIL/);
  });
});
