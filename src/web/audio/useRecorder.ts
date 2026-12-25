import { useCallback, useEffect, useRef, useState } from "react";
import type { ErrorCode } from "../../shared/types.ts";
import { mockScenario } from "../mock.ts";
import type { Recording } from "./recording.ts";

type Options = {
  maxSeconds: number;
  onDone: (recording: Recording) => void;
  onError: (code: ErrorCode) => void;
};

/**
 * A pretend recorder with the timer, level and automatic stop of a real one. Phase 3 puts the
 * microphone behind this same hook, so no screen has to change.
 */
export function useRecorder({ maxSeconds, onDone, onError }: Options) {
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);

  const latest = useRef({ onDone, onError });
  useEffect(() => {
    latest.current = { onDone, onError };
  });

  const finish = useCallback((length: number) => {
    setStartedAt(null);
    setLevel(0);
    if (mockScenario() === "too-short") latest.current.onError("too-short");
    else
      latest.current.onDone({ seconds: length, pieces: [{ wav: new Blob(["mock"]), start: 0 }] });
  }, []);

  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000;
      if (elapsed >= maxSeconds) return finish(maxSeconds);
      setSeconds(elapsed);
      setLevel(0.35 + 0.3 * Math.sin(elapsed * 7) + 0.25 * Math.sin(elapsed * 3.1));
    }, 100);
    return () => clearInterval(timer);
  }, [startedAt, maxSeconds, finish]);

  return {
    isRecording: startedAt !== null,
    seconds,
    level: Math.min(1, Math.max(0, level)),
    start: () => {
      if (mockScenario() === "mic-refused") return onError("mic-refused");
      setSeconds(0);
      setStartedAt(Date.now());
    },
    stop: () => finish(seconds),
  };
}
