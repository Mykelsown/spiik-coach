import { useState } from "react";
import type { EnglishTalk, ErrorCode } from "../../shared/types.ts";
import type { Recording } from "../audio/recording.ts";
import { useRecorder } from "../audio/useRecorder.ts";
import { RecorderPanel } from "../components/RecorderPanel.tsx";
import { QuietButton, Screen } from "../components/ui.tsx";

const MIN_SECONDS = 10;
const MAX_SECONDS = 60;

type Props = {
  talk: EnglishTalk;
  tryNumber: number;
  onDone: (recording: Recording) => void;
  onError: (code: ErrorCode) => void;
};

/** Cues in large text by default: reading aloud hides the habits I want to coach. */
export function SpeakScreen({ talk, tryNumber, onDone, onError }: Props) {
  const recorder = useRecorder({
    minSeconds: MIN_SECONDS,
    maxSeconds: MAX_SECONDS,
    onDone,
    onError,
  });
  const [showText, setShowText] = useState(false);
  return (
    <Screen title={tryNumber > 1 ? "Say it again in English" : "Now say it in English"}>
      {recorder.status !== "recording" && (
        <p className="text-muted">
          You have a minute. Use the cues and find your own words: it doesn't have to match.
        </p>
      )}
      {showText ? (
        <div className="flex flex-col gap-4 text-lg leading-relaxed">
          <p>{talk.opening}</p>
          <p>{talk.middle}</p>
          <p>{talk.close}</p>
        </div>
      ) : (
        <ol className="flex flex-col gap-5">
          {talk.cues.filter(Boolean).map((cue) => (
            <li
              key={cue}
              className="border-l-4 border-marigold pl-4 text-[1.7rem] leading-tight font-bold"
            >
              {cue}
            </li>
          ))}
        </ol>
      )}
      <QuietButton onClick={() => setShowText(!showText)}>
        {showText ? "Show the cues" : "Show full text"}
      </QuietButton>
      <RecorderPanel recorder={recorder} maxSeconds={MAX_SECONDS} startLabel="Start speaking" />
    </Screen>
  );
}
