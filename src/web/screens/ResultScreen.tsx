import { emptySpaces } from "../../scoring/words.ts";
import type { TalkResult } from "../../shared/types.ts";
import { countFillers } from "../compare.ts";
import { MeasureRow } from "../components/MeasureRow.tsx";
import { Timeline, TimelineKey } from "../components/Timeline.tsx";
import { TipVoice } from "../components/TipVoice.tsx";
import { Transcript } from "../components/Transcript.tsx";
import { Actions, Bilingual, MainButton, Screen } from "../components/ui.tsx";

export function ResultScreen({ result, onAgain }: { result: TalkResult; onAgain: () => void }) {
  const fillers = countFillers(result);
  const { coaching } = result;
  return (
    <Screen title="Here's how you sounded">
      {coaching && <Bilingual local={coaching.strengthLocal} english={coaching.strengthEnglish} />}

      <div className="rounded-2xl bg-card p-5">
        <Timeline talk={result} />
        <TimelineKey />
        <h2 className="mt-5 mb-1 font-bold">
          {fillers === 0 ? "What you said" : `What you said, with ${fillers} marked`}
        </h2>
        <Transcript words={result.words} />
        {emptySpaces(result.words).some((space) => space !== null) && (
          <p className="mt-3 text-sm text-muted">
            A dashed box is an empty space: I heard no words there. It doesn't count as an um.
          </p>
        )}
        {result.words.some((word) => word.filler === "soft") && (
          <p className="mt-3 text-sm text-muted">
            Dotted words can be fillers too. They don't change your score.
          </p>
        )}
      </div>

      <Coaching result={result} />

      <div>
        <h2 className="mb-3 text-xl font-bold">Your four measures</h2>
        <ul className="border-b border-line">
          {result.measures.map((measure) => (
            <MeasureRow key={measure.key} measure={measure} />
          ))}
        </ul>
      </div>
      <Actions>
        <MainButton onClick={onAgain}>Try it again</MainButton>
      </Actions>
    </Screen>
  );
}

export function Coaching({ result: { id, coaching, drill } }: { result: TalkResult }) {
  return (
    <div className="rounded-2xl bg-ink p-5 text-white">
      <h2 className="font-bold text-marigold">Your next thing to work on</h2>
      {coaching ? (
        <>
          <p lang="hi" className="mt-2 text-xl leading-relaxed font-semibold">
            {coaching.tipLocal}
          </p>
          <p className="mt-1 text-white/85">{coaching.tipEnglish}</p>
          <TipVoice key={id} talkId={id} />
        </>
      ) : (
        <p className="mt-2 text-white/85">
          I couldn't write your tip this time. Your numbers are still right, and this drill fits
          them.
        </p>
      )}
      <details className="mt-4 border-t border-white/25 pt-3">
        <summary className="cursor-pointer py-1 font-bold">
          {drill.title}, {drill.minutes} minutes
        </summary>
        <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
          {drill.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-3 text-white/85">{drill.why}</p>
      </details>
    </div>
  );
}
