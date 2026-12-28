import type { useRecorder } from "../audio/useRecorder.ts";
import { Actions, MainButton } from "./ui.tsx";
import { VoiceLine } from "./VoiceLine.tsx";

type Props = {
  recorder: ReturnType<typeof useRecorder>;
  maxSeconds: number;
  /** True for Hindi, whose voice hangs from the line. */
  hangs: boolean;
};

export function RecorderPanel({ recorder, maxSeconds, hangs }: Props) {
  const { status, seconds, levels } = recorder;
  const recording = status === "recording";
  const left = Math.max(0, Math.ceil(maxSeconds - seconds));
  return (
    <Actions>
      {(recording || status === "preparing") && (
        <div className="mb-3 flex items-end gap-4">
          <p
            className="w-[2.2em] text-[2.75rem] leading-none sm:text-5xl font-bold tabular-nums"
            role="timer"
            aria-label="Time left"
          >
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </p>
          <div className="flex-1">
            <VoiceLine levels={levels} seconds={seconds} maxSeconds={maxSeconds} hangs={hangs} />
          </div>
        </div>
      )}
      {recording ? (
        <MainButton onClick={recorder.stop}>
          <span aria-hidden="true" className="size-4 rounded-[3px] bg-white" />
          <span>I'm done</span>
        </MainButton>
      ) : status === "preparing" ? (
        <p role="status" className="flex min-h-16 items-center justify-center text-xl font-bold">
          Getting your recording ready
        </p>
      ) : (
        <MainButton onClick={recorder.start} disabled={status === "starting"}>
          <MicIcon />
          <span>{status === "starting" ? "Allow the microphone" : "Start speaking"}</span>
        </MainButton>
      )}
    </Actions>
  );
}

function MicIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
      <rect x="8" y="2" width="8" height="13" rx="4" fill="currentColor" />
      <path
        d="M4.5 11a7.5 7.5 0 0 0 15 0M12 18.5V22"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
