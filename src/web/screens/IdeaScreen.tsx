import type { ErrorCode } from "../../shared/types.ts";
import type { Recording } from "../audio/recording.ts";
import { useRecorder } from "../audio/useRecorder.ts";
import { RecorderPanel } from "../components/RecorderPanel.tsx";
import { Bilingual, Screen } from "../components/ui.tsx";

const MIN_SECONDS = 3;
const MAX_SECONDS = 29; // Sarvam takes 30 at most

type Props = { onDone: (recording: Recording) => void; onError: (code: ErrorCode) => void };

export function IdeaScreen({ onDone, onError }: Props) {
  const recorder = useRecorder({
    minSeconds: MIN_SECONDS,
    maxSeconds: MAX_SECONDS,
    onDone,
    onError,
  });
  return (
    <Screen title="What do you want to say?">
      <Bilingual
        local="अपनी बात हिंदी में कहिए, जैसे किसी दोस्त से कह रहे हों।"
        english="Say your idea in Hindi, the way you'd tell a friend."
      />
      <div>
        <p className="font-semibold">Not sure where to start? Answer these:</p>
        <ul className="mt-2 flex flex-col gap-3">
          <li>
            <Prompt local="आप क्या चाहते हैं?" english="What do you want?" />
          </li>
          <li>
            <Prompt local="यह क्यों ज़रूरी है?" english="Why does it matter?" />
          </li>
          <li>
            <Prompt local="आगे क्या होना चाहिए?" english="What should happen next?" />
          </li>
        </ul>
      </div>
      <p className="text-sm text-muted">
        Your recording is sent to Sarvam to be transcribed. Spiik doesn't keep it.
      </p>
      <RecorderPanel recorder={recorder} maxSeconds={MAX_SECONDS} startLabel="Start speaking" />
    </Screen>
  );
}

function Prompt({ local, english }: { local: string; english: string }) {
  return (
    <p className="border-l-4 border-marigold pl-3">
      <span lang="hi">{local}</span> <span className="text-muted">{english}</span>
    </p>
  );
}
