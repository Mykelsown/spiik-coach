import { useState } from "react";
import type { EnglishTalk, ErrorCode, IdeaStep, TalkResult, TalkStep } from "../shared/types.ts";
import { ApiError, sendIdea, sendTalk } from "./api.ts";
import type { Recording } from "./audio/recording.ts";
import { CompareScreen } from "./screens/CompareScreen.tsx";
import { IdeaScreen } from "./screens/IdeaScreen.tsx";
import { LanguageScreen } from "./screens/LanguageScreen.tsx";
import { ProblemScreen } from "./screens/ProblemScreen.tsx";
import { ResultScreen } from "./screens/ResultScreen.tsx";
import { SpeakScreen } from "./screens/SpeakScreen.tsx";
import { TalkScreen } from "./screens/TalkScreen.tsx";
import { WorkingScreen, type StepText } from "./screens/WorkingScreen.tsx";

const LANGUAGE = "hi-IN"; // the only one for now

type View =
  | { name: "idea-working"; step: IdeaStep | null }
  | { name: "speak-working"; step: TalkStep | null }
  | { name: "language" | "idea" | "talk" | "speak" | "result" }
  // `recording` is kept in the page only, so a failed send doesn't mean saying it all again.
  | { name: "problem"; from: "idea" | "speak"; code: ErrorCode; recording: Recording | null };

const IDEA_STEPS: StepText<IdeaStep> = [
  { step: "listening", text: "Listening to your Hindi" },
  { step: "writing", text: "Writing your English talk" },
];
const TALK_STEPS: StepText<TalkStep> = [
  { step: "listening", text: "Listening to your talk" },
  { step: "measuring", text: "Counting ums, pace and pauses" },
  { step: "coaching", text: "Choosing one tip for you" },
];

const codeOf = (error: unknown): ErrorCode => (error instanceof ApiError ? error.code : "problem");

export function App() {
  const [view, setView] = useState<View>({ name: "language" });
  const [talk, setTalk] = useState<EnglishTalk | null>(null);
  const [results, setResults] = useState<TalkResult[]>([]);

  function restart() {
    setTalk(null);
    setResults([]);
    setView({ name: "idea" });
  }

  async function submitIdea(recording: Recording) {
    setView({ name: "idea-working", step: null });
    try {
      const idea = await sendIdea(recording, LANGUAGE, (step) =>
        setView({ name: "idea-working", step }),
      );
      setTalk(idea.talk);
      setView({ name: "talk" });
    } catch (error) {
      setView({ name: "problem", from: "idea", code: codeOf(error), recording });
    }
  }

  async function submitTalk(recording: Recording) {
    setView({ name: "speak-working", step: null });
    try {
      const result = await sendTalk(recording, LANGUAGE, results.length + 1, (step) =>
        setView({ name: "speak-working", step }),
      );
      setResults([...results, result]);
      setView({ name: "result" });
    } catch (error) {
      setView({ name: "problem", from: "speak", code: codeOf(error), recording });
    }
  }

  function screen() {
    switch (view.name) {
      case "language":
        return <LanguageScreen onPick={() => setView({ name: "idea" })} />;
      case "idea":
        return (
          <IdeaScreen
            onDone={submitIdea}
            onError={(code) => setView({ name: "problem", from: "idea", code, recording: null })}
          />
        );
      case "idea-working":
        return (
          <WorkingScreen title="Turning it into English" steps={IDEA_STEPS} current={view.step} />
        );
      case "talk":
        return (
          talk && (
            <TalkScreen
              talk={talk}
              onReady={() => setView({ name: "speak" })}
              onRestart={restart}
            />
          )
        );
      case "speak":
        return (
          talk && (
            <SpeakScreen
              talk={talk}
              tryNumber={results.length + 1}
              onDone={submitTalk}
              onError={(code) => setView({ name: "problem", from: "speak", code, recording: null })}
            />
          )
        );
      case "speak-working":
        return <WorkingScreen title="Well done" steps={TALK_STEPS} current={view.step} />;
      case "result": {
        const [first, latest] = [results[0], results.at(-1)];
        if (!first || !latest) return null;
        const again = () => setView({ name: "speak" });
        return results.length === 1 ? (
          <ResultScreen result={first} onAgain={again} />
        ) : (
          <CompareScreen
            first={first}
            latest={latest}
            tryNumber={results.length}
            onAgain={again}
            onRestart={restart}
          />
        );
      }
      case "problem": {
        const { from, code, recording } = view;
        const record = () => setView({ name: from });
        const resend = () => {
          if (!recording) return record();
          void (from === "idea" ? submitIdea(recording) : submitTalk(recording));
        };
        return <ProblemScreen code={code} onResend={resend} onRecord={record} />;
      }
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-5 pt-5 pb-8">
      <p className="text-lg font-bold text-leaf">Spiik</p>
      {/* A new key per screen, so each one starts fresh and its heading takes focus. */}
      <div key={`${view.name}-${results.length}`} className="flex flex-1 flex-col">
        {screen()}
      </div>
    </main>
  );
}
