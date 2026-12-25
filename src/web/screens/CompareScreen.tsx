import type { TalkResult } from "../../shared/types.ts";
import { compareTalks, type Change } from "../compare.ts";
import { Timeline, TimelineKey } from "../components/Timeline.tsx";
import { Actions, MainButton, QuietButton, Screen } from "../components/ui.tsx";
import { Coaching } from "./ResultScreen.tsx";

type Props = {
  first: TalkResult;
  latest: TalkResult;
  tryNumber: number;
  onAgain: () => void;
  onRestart: () => void;
};

const TAGS: Record<Change["direction"], { text: string; className: string }> = {
  better: { text: "Better", className: "bg-leaf text-white" },
  same: { text: "Steady", className: "bg-line text-ink" },
  worse: { text: "Next time", className: "bg-marigold text-ink" },
  unknown: { text: "Not measured", className: "bg-line text-ink" },
};

export function CompareScreen({ first, latest, tryNumber, onAgain, onRestart }: Props) {
  const changes = compareTalks(first, latest);
  // The biggest news leads: the first thing that improved, or the ums if nothing did.
  const lead = changes.find((change) => change.direction === "better") ?? changes[0]!;
  const scaleSeconds = Math.max(first.durationSeconds, latest.durationSeconds);
  return (
    <Screen title={lead.headline}>
      <p className="text-lg text-muted">{lead.comment}</p>

      <div className="flex flex-col gap-4 rounded-2xl bg-card p-5">
        <div>
          <h2 className="font-bold">Try 1</h2>
          <Timeline talk={first} scaleSeconds={scaleSeconds} />
        </div>
        <div>
          <h2 className="font-bold">Try {tryNumber}</h2>
          <Timeline talk={latest} scaleSeconds={scaleSeconds} />
        </div>
        <TimelineKey />
      </div>

      <ul className="border-b border-line">
        {changes
          .filter((change) => change !== lead)
          .map((change) => (
            <li key={change.key} className="border-t border-line py-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-bold">{change.headline}</h3>
                <span
                  className={`shrink-0 rounded-full px-3 py-0.5 text-sm font-semibold ${TAGS[change.direction].className}`}
                >
                  {TAGS[change.direction].text}
                </span>
              </div>
              <p className="mt-1 text-muted">{change.comment}</p>
            </li>
          ))}
      </ul>

      <Coaching result={latest} />
      <Actions>
        <MainButton onClick={onAgain}>Try it once more</MainButton>
        <QuietButton onClick={onRestart}>Start a new idea</QuietButton>
      </Actions>
    </Screen>
  );
}
