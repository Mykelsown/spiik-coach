import type { TalkResult } from "../../shared/types.ts";
import { compareTalks, type Change } from "../compare.ts";
import { TalkStrip, TalkStripKey } from "../components/TalkStrip.tsx";
import { Tip } from "../components/Tip.tsx";
import { Actions, MainButton, QuietButton, Title } from "../components/ui.tsx";

type Props = {
  first: TalkResult;
  latest: TalkResult;
  tryNumber: number;
  onAgain: () => void;
  onRestart: () => void;
};

const TAGS: Record<Change["direction"], { text: string; className: string }> = {
  better: { text: "Better", className: "border-ink bg-ink text-white" },
  same: { text: "Steady", className: "border-ink" },
  worse: { text: "Next time", className: "border-dashed border-ink" },
  unknown: { text: "Not measured", className: "border-line text-muted" },
};

export function CompareScreen({ first, latest, tryNumber, onAgain, onRestart }: Props) {
  const changes = compareTalks(first, latest);
  // The biggest news leads: the first thing that improved, or the ums if nothing did.
  const lead = changes.find((change) => change.direction === "better") ?? changes[0]!;
  const scaleSeconds = Math.max(first.durationSeconds, latest.durationSeconds);
  return (
    <>
      <div className="flex flex-col gap-3 pb-8 lg:pt-6">
        <Title>{lead.headline}</Title>
        <p className="text-xl">{lead.comment}</p>
      </div>
      <section className="bleed bg-sky pt-6 pb-8" aria-label="Both tries on a line">
        <h2 className="text-lg font-bold">Try 1</h2>
        <TalkStrip talk={first} scaleSeconds={scaleSeconds} />
        <h2 className="mt-5 text-lg font-bold">Try {tryNumber}</h2>
        <TalkStrip talk={latest} scaleSeconds={scaleSeconds} />
        <div className="mt-4">
          <TalkStripKey />
        </div>
      </section>
      <div className="flex flex-col lg:grid lg:grid-cols-2 lg:items-start lg:gap-16">
        <ul className="py-8">
          {changes
            .filter((change) => change !== lead)
            .map((change) => (
              <li key={change.key} className="border-b-2 border-line py-4 first:pt-0 last:border-0">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-xl font-bold">{change.headline}</h3>
                  <span
                    className={`shrink-0 rounded-full border-2 px-3 text-base font-semibold ${TAGS[change.direction].className}`}
                  >
                    {TAGS[change.direction].text}
                  </span>
                </div>
                <p className="mt-1 text-muted">{change.comment}</p>
              </li>
            ))}
        </ul>
        <Tip result={latest} />
      </div>
      <div className="pt-6 pb-4">
        <QuietButton onClick={onRestart}>Start a new idea</QuietButton>
      </div>
      <Actions>
        <MainButton onClick={onAgain}>
          <span>Try it once more</span>
        </MainButton>
      </Actions>
    </>
  );
}
