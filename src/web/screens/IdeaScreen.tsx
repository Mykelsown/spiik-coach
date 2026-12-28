import type { ErrorCode } from "../../shared/types.ts";
import type { Recording } from "../audio/recording.ts";
import { useRecorder } from "../audio/useRecorder.ts";
import { RecorderPanel } from "../components/RecorderPanel.tsx";
import { Split, Title } from "../components/ui.tsx";

const MIN_SECONDS = 3;
const MAX_SECONDS = 29; // Sarvam takes 30 at most

const PROMPTS = [
  { local: "आप क्या चाहते हैं?", english: "What do you want?" },
  { local: "यह क्यों ज़रूरी है?", english: "Why does it matter?" },
  { local: "आगे क्या होना चाहिए?", english: "What should happen next?" },
];

type Props = { onDone: (recording: Recording) => void; onError: (code: ErrorCode) => void };

export function IdeaScreen({ onDone, onError }: Props) {
  const recorder = useRecorder({
    minSeconds: MIN_SECONDS,
    maxSeconds: MAX_SECONDS,
    onDone,
    onError,
  });
  return (
    <Split
      left={
        <>
          <Title>What do you want to say?</Title>
          <div>
            <p lang="hi" className="text-xl font-semibold">
              अपनी बात हिंदी में कहिए, जैसे किसी दोस्त से कह रहे हों।
            </p>
            <p className="mt-1">Say your idea in Hindi, the way you'd tell a friend.</p>
          </div>
        </>
      }
      right={
        <>
          <ul className="flex flex-col gap-3 md:gap-8" aria-label="Questions to help you start">
            {PROMPTS.map(({ local, english }) => (
              <li key={english}>
                <p lang="hi" className="hang text-[1.75rem] md:text-[3.25rem] lg:text-[2.75rem]">
                  {local}
                </p>
                <p className="md:text-xl">{english}</p>
              </li>
            ))}
          </ul>
          <p className="text-base">
            Your recording is sent to Sarvam to be transcribed. Spiik doesn't keep it.
          </p>
          <RecorderPanel recorder={recorder} maxSeconds={MAX_SECONDS} hangs />
        </>
      }
    />
  );
}
