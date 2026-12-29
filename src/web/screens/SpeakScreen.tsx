import { useState } from "react";
import type { EnglishTalk, ErrorCode } from "../../shared/types.ts";
import type { Recording } from "../audio/recording.ts";
import { useRecorder } from "../audio/useRecorder.ts";
import { RecorderPanel } from "../components/RecorderPanel.tsx";
import { QuietButton, Split, Title } from "../components/ui.tsx";

const MAX_SECONDS = 60;

/** 10 seconds, or less when the talk itself is shorter than that. Three words a second is fast. */
function fewestSeconds({ opening, middle, close }: EnglishTalk): number {
  const words = `${opening} ${middle} ${close}`.split(/\s+/).filter(Boolean).length;
  return Math.min(10, Math.max(2, Math.floor(words / 3)));
}

type Props = {
  talk: EnglishTalk;
  tryNumber: number;
  onDone: (recording: Recording) => void;
  onError: (code: ErrorCode) => void;
};

/** Cues in large text by default: reading aloud hides the habits I want to coach. */
export function SpeakScreen({ talk, tryNumber, onDone, onError }: Props) {
  const recorder = useRecorder({
    minSeconds: fewestSeconds(talk),
    maxSeconds: MAX_SECONDS,
    onDone,
    onError,
  });
  const [showText, setShowText] = useState(false);
  return (
    <Split
      left={
        <>
          <Title>{tryNumber > 1 ? "Say it again in English" : "Now say it in English"}</Title>
          {/* On a phone the cues need this room once the recording starts. */}
          <p className={`text-lg ${recorder.status === "recording" ? "max-md:hidden" : ""}`}>
            You have a minute. Use the cues and find your own words: it doesn't have to match.
          </p>
        </>
      }
      right={
        <>
          {showText ? (
            <div className="text-[1.25rem] font-medium">
              {[talk.opening, talk.middle, talk.close].filter(Boolean).map((part) => (
                <p key={part} className="ruled mb-3">
                  {part}
                </p>
              ))}
            </div>
          ) : (
            <ol className="flex flex-col gap-4 md:gap-8">
              {talk.cues.filter(Boolean).map((cue) => (
                <li key={cue} className="stand text-[2rem] md:text-[3.5rem] lg:text-[3rem]">
                  {cue}
                </li>
              ))}
            </ol>
          )}
          <QuietButton onClick={() => setShowText(!showText)}>
            {showText ? "Show the cues" : "Show full text"}
          </QuietButton>
          <RecorderPanel recorder={recorder} maxSeconds={MAX_SECONDS} hangs={false} />
        </>
      }
    />
  );
}
