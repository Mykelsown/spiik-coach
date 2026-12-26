const HEADER_BYTES = 44;
const SAMPLE_RATE = 16_000;

/**
 * How long a WAV from the page is, or null if it isn't the exact format the page makes: 16 kHz,
 * mono, 16-bit. Anyone can skip the page, so the length is worked out here and never trusted.
 */
export function wavSeconds(wav: Buffer): number | null {
  if (wav.length <= HEADER_BYTES) return null;
  const ok =
    wav.toString("latin1", 0, 4) === "RIFF" &&
    wav.toString("latin1", 8, 16) === "WAVEfmt " &&
    wav.readUInt16LE(20) === 1 &&
    wav.readUInt16LE(22) === 1 &&
    wav.readUInt32LE(24) === SAMPLE_RATE &&
    wav.readUInt16LE(34) === 16 &&
    wav.toString("latin1", 36, 40) === "data" &&
    wav.readUInt32LE(40) === wav.length - HEADER_BYTES;
  return ok ? (wav.length - HEADER_BYTES) / 2 / SAMPLE_RATE : null;
}
