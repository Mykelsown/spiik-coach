import { emptySpaces } from "../../scoring/words.ts";
import type { TalkResult } from "../../shared/types.ts";
import { countFillers } from "../compare.ts";
import { MeasureRow } from "../components/MeasureRow.tsx";
import { TalkStrip, TalkStripKey } from "../components/TalkStrip.tsx";
import { Tip } from "../components/Tip.tsx";
import { Transcript } from "../components/Transcript.tsx";
import { Actions, MainButton, Title } from "../components/ui.tsx";

export function ResultScreen({ result, onAgain }: { result: TalkResult; onAgain: () => void }) {
  const fillers = countFillers(result);
  const { coaching } = result;
  return (
    <>
      <div className="flex flex-col gap-4 pb-8 lg:pt-6">
        <Title>Here's how you sounded</Title>
        {coaching && (
          <div className="max-w-3xl text-pretty">
            <p lang="hi" className="text-xl font-semibold">
              {coaching.strengthLocal}
            </p>
            <p className="mt-1">{coaching.strengthEnglish}</p>
          </div>
        )}
      </div>
      <section className="bleed bg-sky pt-6 pb-8" aria-label="Your talk on a line">
        <TalkStrip talk={result} />
        <div className="mt-4">
          <TalkStripKey />
        </div>
      </section>
      <div className="flex flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        <section className="py-8">
          <h2 className="mb-2 text-2xl font-bold">
            {fillers === 0 ? "What you said" : `What you said, with ${fillers} marked`}
          </h2>
          <Transcript words={result.words} />
          {emptySpaces(result.words).some((space) => space !== null) && (
            <p className="mt-3 text-base text-muted">
              A dashed box is an empty space: I heard no words there. It doesn't count as an um.
            </p>
          )}
          {result.words.some((word) => word.filler === "soft") && (
            <p className="mt-3 text-base text-muted">
              Dotted words can be fillers too. They don't change your score.
            </p>
          )}
        </section>
        <Tip result={result} />
      </div>
      <section className="py-10">
        <h2 className="mb-6 text-2xl font-bold">Your four measures</h2>
        <ul className="grid gap-x-16 gap-y-10 md:grid-cols-2">
          {result.measures.map((measure) => (
            <MeasureRow key={measure.key} measure={measure} />
          ))}
        </ul>
      </section>
      <Actions>
        <MainButton onClick={onAgain}>
          <span>Try it again</span>
        </MainButton>
      </Actions>
    </>
  );
}
