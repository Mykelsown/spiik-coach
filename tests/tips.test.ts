import { describe, expect, it, vi } from "vitest";
import type { SarvamClient } from "../src/server/sarvam/client.ts";
import { createTipStore } from "../src/server/tips.ts";

const MINUTE = 60_000;

function setUp() {
  let time = 0;
  const speak = vi.fn<SarvamClient["speak"]>(async () => ({
    audioBase64: "bXAz",
    mime: "audio/mpeg",
  }));
  const tips = createTipStore(() => time);
  tips.add("a", "tip", "hi-IN");
  return {
    speak,
    voice: (id = "a") => tips.voice(id, { speak } as unknown as SarvamClient),
    wait: (ms: number) => (time += ms),
  };
}

describe("the tip store", () => {
  it("pays for each tip once, even when it is asked for twice at the same moment", async () => {
    const { speak, voice } = setUp();
    const [first] = await Promise.all([voice(), voice()]);
    await voice();
    expect(first?.audio.toString()).toBe("mp3");
    expect(speak).toHaveBeenCalledExactlyOnceWith("tip", "hi-IN");
  });

  it("forgets a tip after 10 minutes", async () => {
    const { speak, voice, wait } = setUp();
    wait(10 * MINUTE - 1);
    expect(await voice()).not.toBeNull();
    wait(1);
    expect(await voice()).toBeNull();
    expect(speak).toHaveBeenCalledTimes(1);
  });

  it("never calls Sarvam for an id it does not know", async () => {
    const { speak, voice } = setUp();
    expect(await voice("b")).toBeNull();
    expect(speak).not.toHaveBeenCalled();
  });

  it("can try again after a failure", async () => {
    const { speak, voice } = setUp();
    speak.mockRejectedValueOnce(new Error("busy"));
    await expect(voice()).rejects.toThrow("busy");
    expect(await voice()).not.toBeNull();
  });
});
