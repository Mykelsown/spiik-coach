import { useEffect, useRef, useState } from "react";
import type { ErrorCode } from "../../shared/types.ts";
import { mockScenario } from "../mock.ts";
import { prepareRecording, type Recording } from "./recording.ts";

type Options = {
  minSeconds: number;
  maxSeconds: number;
  onDone: (recording: Recording) => void;
  onError: (code: ErrorCode) => void;
};

type Status = "idle" | "starting" | "recording" | "preparing";

/** Turns a loudness into 0 to 1 the way ears hear it, so normal speech fills half the meter. */
function meterLevel(samples: Float32Array): number {
  const loudness = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length);
  const decibels = 20 * Math.log10(Math.max(loudness, 1e-5));
  return Math.min(1, Math.max(0, (decibels + 55) / 45));
}

/** Records the microphone, with a timer, a level and an automatic stop. */
export function useRecorder({ minSeconds, maxSeconds, onDone, onError }: Options) {
  const [status, setStatus] = useState<Status>("idle");
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>([]); // ten a second
  const stopRef = useRef<(() => void) | null>(null);
  const closeRef = useRef<(() => void) | null>(null);
  const gone = useRef(false);

  // Leaving the screen lets go of the microphone and drops the recording.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      closeRef.current?.();
    };
  }, []);

  async function start() {
    if (status !== "idle") return;
    setStatus("starting");
    setSeconds(0);
    setLevels([]);

    // Made inside the tap, because phones only let a tap start audio.
    const context = new AudioContext();
    let stream: MediaStream;
    try {
      if (mockScenario() === "mic-refused") throw new Error("mock: refused");
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      void context.close();
      if (!gone.current) onError("mic-refused");
      return;
    }

    let timer: ReturnType<typeof setInterval> | undefined;
    const close = () => {
      clearInterval(timer);
      stream.getTracks().forEach((track) => track.stop());
      if (context.state !== "closed") void context.close();
      stopRef.current = null;
      closeRef.current = null;
    };
    closeRef.current = close;
    if (gone.current) return close();

    try {
      void context.resume();
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      context.createMediaStreamSource(stream).connect(analyser);
      const heard = new Float32Array(analyser.fftSize);

      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        close();
        if (gone.current) return;
        setStatus("preparing");
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType });
          const result = await prepareRecording(blob, { minSeconds, maxSeconds });
          if (gone.current) return;
          if (typeof result === "string") onError(result);
          else onDone(result);
        } catch {
          if (!gone.current) onError("problem");
        }
      };
      stopRef.current = () => {
        if (recorder.state !== "inactive") recorder.stop();
      };

      recorder.start();
      const startedAt = performance.now();
      setStatus("recording");
      timer = setInterval(() => {
        const elapsed = (performance.now() - startedAt) / 1000;
        analyser.getFloatTimeDomainData(heard);
        setSeconds(Math.min(elapsed, maxSeconds));
        const level = meterLevel(heard);
        setLevels((before) => [...before, level]);
        if (elapsed >= maxSeconds) stopRef.current?.();
      }, 100);
    } catch {
      close();
      onError("problem");
    }
  }

  return { status, seconds, levels, start, stop: () => stopRef.current?.() };
}
