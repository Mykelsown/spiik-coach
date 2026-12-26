import { describe, expect, it } from "vitest";
import { joinPieces } from "../src/server/join.ts";
import { joinWavs, wavSeconds } from "../src/server/wav.ts";
import { cutPieces, encodeWav, SAMPLE_RATE } from "../src/web/audio/wav.ts";

/** A steady tone, loud enough to count as speech, with silences where asked. */
function tone(seconds: number, silences: [from: number, to: number][] = []): Float32Array {
  const samples = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let i = 0; i < samples.length; i++) {
    const at = i / SAMPLE_RATE;
    const quiet = silences.some(([from, to]) => at >= from && at < to);
    samples[i] = quiet ? 0 : 0.5 * Math.sin(2 * Math.PI * 220 * at);
  }
  return samples;
}

function check(samples: Float32Array) {
  const pieces = cutPieces(samples);
  let next = 0;
  for (const piece of pieces) {
    expect(piece.start).toBeCloseTo(next / SAMPLE_RATE, 6);
    expect(piece.samples.length / SAMPLE_RATE).toBeLessThanOrEqual(25);
    next += piece.samples.length;
  }
  expect(next).toBe(samples.length);
  return pieces;
}

describe("cutPieces", () => {
  it("leaves a clip under 25 seconds whole", () => {
    expect(check(tone(24.9))).toHaveLength(1);
  });

  it("cuts inside a silence at a known point", () => {
    const pieces = check(tone(40, [[21, 21.6]]));
    expect(pieces).toHaveLength(2);
    expect(pieces[1]!.start).toBeGreaterThan(21);
    expect(pieces[1]!.start).toBeLessThan(21.6);
  });

  it("ignores a silence that comes too early to be useful", () => {
    const pieces = check(tone(40, [[10, 12]]));
    expect(pieces[1]!.start).toBeGreaterThanOrEqual(18);
  });

  it("still cuts in time when there is no silence at all", () => {
    expect(check(tone(40))).toHaveLength(2);
  });

  it("cuts exactly 60 seconds into pieces that add up to 60", () => {
    const pieces = check(
      tone(60, [
        [22, 22.5],
        [44, 44.5],
      ]),
    );
    expect(pieces).toHaveLength(3);
  });

  it("never leaves a scrap too short to transcribe at the end", () => {
    expect(check(tone(25.2)).at(-1)!.samples.length).toBeGreaterThanOrEqual(SAMPLE_RATE);
  });
});

describe("encodeWav", () => {
  it("writes a 16 kHz, mono, 16-bit file that the server accepts", async () => {
    const wav = Buffer.from(await encodeWav(tone(2.5)).arrayBuffer());
    expect(wavSeconds(wav)).toBe(2.5);
  });

  it("keeps the loudest values inside 16 bits", async () => {
    const wav = Buffer.from(await encodeWav(new Float32Array([1.5, -1.5])).arrayBuffer());
    expect([wav.readInt16LE(44), wav.readInt16LE(46)]).toEqual([32767, -32768]);
  });
});

describe("joinWavs", () => {
  it("puts cut pieces back together exactly", async () => {
    const whole = tone(29);
    const toBuffer = async (samples: Float32Array) =>
      Buffer.from(await encodeWav(samples).arrayBuffer());
    const pieces = await Promise.all(cutPieces(whole).map((piece) => toBuffer(piece.samples)));
    expect(pieces).toHaveLength(2);
    expect(joinWavs(pieces).equals(await toBuffer(whole))).toBe(true);
  });
});

describe("wavSeconds", () => {
  it("refuses anything that is not the format the page sends", async () => {
    expect(wavSeconds(Buffer.from("not a wav"))).toBeNull();
    const stereo = Buffer.from(await encodeWav(tone(1)).arrayBuffer());
    stereo.writeUInt16LE(2, 22);
    expect(wavSeconds(stereo)).toBeNull();
    const cutOff = Buffer.from(await encodeWav(tone(1)).arrayBuffer()).subarray(0, 1000);
    expect(wavSeconds(cutOff)).toBeNull();
  });
});

describe("joinPieces", () => {
  const word = (text: string, start: number, end: number) => ({ text, start, end });

  it("moves a word at 0.5 s in a piece that starts at 23.4 s to 23.9 s", () => {
    const joined = joinPieces([
      { start: 0, transcript: "Hello.", words: [word("Hello.", 0.2, 0.6)] },
      { start: 23.4, transcript: "world", words: [word("world", 0.5, 0.9)] },
    ]);
    expect(joined.map((w) => w.text)).toEqual(["Hello.", "world"]);
    expect(joined[0]!.start).toBeCloseTo(0.2);
    expect(joined[1]!.start).toBeCloseTo(23.9);
    expect(joined[1]!.end).toBeCloseTo(24.3);
  });

  it("borrows punctuation from the transcript when the timed words have none", () => {
    const words = [word("i", 0, 0.1), word("tried", 0.2, 0.5), word("then", 4, 4.3)];
    const joined = joinPieces([{ start: 10, transcript: "I tried. Then", words }]);
    expect(joined.map((w) => w.text)).toEqual(["I", "tried.", "Then"]);
    expect(joined[2]!.start).toBeCloseTo(14);
  });

  it("keeps the timed words when they do not line up with the transcript", () => {
    const words = [word("um", 0, 0.1), word("tried", 0.2, 0.5)];
    const joined = joinPieces([{ start: 0, transcript: "Tried.", words }]);
    expect(joined.map((w) => w.text)).toEqual(["um", "tried"]);
  });
});
