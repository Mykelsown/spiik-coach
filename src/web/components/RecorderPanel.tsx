import type { useRecorder } from "../audio/useRecorder.ts";
import { Actions, MainButton } from "./ui.tsx";

type Props = { recorder: ReturnType<typeof useRecorder>; maxSeconds: number; startLabel: string };

const BARS = 24;

export function RecorderPanel({ recorder, maxSeconds, startLabel }: Props) {
  if (recorder.status === "preparing") {
    return (
      <Actions>
        <p role="status" className="py-4 text-center text-lg font-semibold">
          Getting your recording ready
        </p>
      </Actions>
    );
  }
  if (recorder.status !== "recording") {
    return (
      <Actions>
        <MainButton onClick={recorder.start} disabled={recorder.status === "starting"}>
          {recorder.status === "starting" ? "Allow the microphone to start" : startLabel}
        </MainButton>
      </Actions>
    );
  }
  const left = Math.max(0, Math.ceil(maxSeconds - recorder.seconds));
  return (
    <Actions>
      <div className="mb-3 flex items-center gap-4">
        <p className="w-20 text-4xl font-bold tabular-nums" role="timer" aria-label="Seconds left">
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </p>
        <div
          className="flex h-8 flex-1 items-center gap-1"
          role="meter"
          aria-label="Microphone level"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(recorder.level * 100)}
        >
          {Array.from({ length: BARS }, (_, i) => (
            <span
              key={i}
              className={`h-full flex-1 rounded-full ${i / BARS < recorder.level ? "bg-leaf" : "bg-line"}`}
            />
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={recorder.stop}
        className="flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-ink px-6 py-3 text-lg font-bold text-white hover:bg-leaf"
      >
        <span aria-hidden="true" className="size-4 rounded-sm bg-white" />
        I'm done
      </button>
    </Actions>
  );
}
