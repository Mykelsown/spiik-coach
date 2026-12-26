import { cutPieces, encodeWav, isSilent, SAMPLE_RATE } from "./wav.ts";

/** A finished recording, already cut into pieces that Sarvam accepts. */
export type Piece = { wav: Blob; start: number }; // start is in seconds
export type Recording = { seconds: number; pieces: Piece[] };

/**
 * Safari records MP4 and Chrome records WebM, so the browser decodes whatever it made. Decoding
 * into a 16 kHz context also changes the sample rate to the one Sarvam wants.
 */
async function decode(blob: Blob): Promise<Float32Array> {
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  const mono = new Float32Array(audio.length);
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const data = audio.getChannelData(channel);
    for (let i = 0; i < mono.length; i++) mono[i]! += data[i]! / audio.numberOfChannels;
  }
  return mono;
}

export async function prepareRecording(
  blob: Blob,
  { minSeconds, maxSeconds }: { minSeconds: number; maxSeconds: number },
): Promise<Recording | "too-short" | "no-speech"> {
  // The automatic stop can land a moment late, so anything over the limit is dropped here.
  const samples = (await decode(blob)).subarray(0, maxSeconds * SAMPLE_RATE);
  const seconds = samples.length / SAMPLE_RATE;
  if (seconds < minSeconds) return "too-short";
  if (isSilent(samples)) return "no-speech";
  const pieces = cutPieces(samples).map(({ samples, start }) => ({
    wav: encodeWav(samples),
    start,
  }));
  return { seconds, pieces };
}
