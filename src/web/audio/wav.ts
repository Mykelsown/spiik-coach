/** The format Sarvam gets: 16 kHz, mono, 16-bit WAV. */
export const SAMPLE_RATE = 16_000;

// Sarvam takes 30 seconds at most. 25 leaves room, and cutting after 18 keeps the pieces few.
const LONGEST_SECONDS = 25;
const EARLIEST_CUT_SECONDS = 18;
const SHORTEST_LAST_SECONDS = 1;
const WINDOW = Math.round(0.3 * SAMPLE_RATE);
const STEP = Math.round(0.02 * SAMPLE_RATE);

export type SamplePiece = { samples: Float32Array; start: number }; // start is in seconds

function energy(samples: Float32Array, from: number, to: number): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += samples[i]! ** 2;
  return sum;
}

/** The middle of the quietest 0.3 seconds between two points. */
function quietestPoint(samples: Float32Array, from: number, to: number): number {
  let best = from;
  let lowest = Infinity;
  for (let at = from; at + WINDOW <= to; at += STEP) {
    const loudness = energy(samples, at, at + WINDOW);
    if (loudness < lowest) {
      lowest = loudness;
      best = at;
    }
  }
  return best + Math.round(WINDOW / 2);
}

/** Cuts a recording into pieces Sarvam accepts, at a quiet moment so no word is split. */
export function cutPieces(samples: Float32Array): SamplePiece[] {
  const pieces: SamplePiece[] = [];
  let start = 0;
  while (samples.length - start > LONGEST_SECONDS * SAMPLE_RATE) {
    const latest = Math.min(
      start + LONGEST_SECONDS * SAMPLE_RATE,
      samples.length - SHORTEST_LAST_SECONDS * SAMPLE_RATE,
    );
    const cut = quietestPoint(samples, start + EARLIEST_CUT_SECONDS * SAMPLE_RATE, latest);
    pieces.push({ samples: samples.subarray(start, cut), start: start / SAMPLE_RATE });
    start = cut;
  }
  pieces.push({ samples: samples.subarray(start), start: start / SAMPLE_RATE });
  return pieces;
}

export function encodeWav(samples: Float32Array): Blob {
  const bytes = samples.length * 2;
  const view = new DataView(new ArrayBuffer(44 + bytes));
  const text = (at: number, value: string) =>
    [...value].forEach((char, i) => view.setUint8(at + i, char.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + bytes, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // plain PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, bytes, true);
  samples.forEach((sample, i) => {
    const value = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(value * (value < 0 ? 32768 : 32767)), true);
  });
  return new Blob([view], { type: "audio/wav" });
}

/** True when nothing in the recording is louder than faint room noise. */
export function isSilent(samples: Float32Array): boolean {
  for (let at = 0; at < samples.length; at += WINDOW) {
    const to = Math.min(at + WINDOW, samples.length);
    if (Math.sqrt(energy(samples, at, to) / (to - at)) > 0.003) return false;
  }
  return true;
}
