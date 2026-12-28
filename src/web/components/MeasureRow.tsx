import { FILLERS_UP_TO, PACE_WITHIN } from "../../scoring/targets.ts";
import type { Measure } from "../../shared/types.ts";

type Scale = { name: string; min: number; max: number; from: number; to: number };

/** What each line covers, and where the practice target sits on it. */
const SCALES: Record<Measure["key"], Scale> = {
  fillers: { name: "Filler words", min: 0, max: 12, from: 0, to: FILLERS_UP_TO[0].max },
  pace: { name: "Pace", min: 50, max: 220, from: PACE_WITHIN[0].min, to: PACE_WITHIN[0].max },
  pauses: { name: "Long pauses", min: 0, max: 4, from: 0, to: 0 },
  clarity: { name: "Clarity", min: 1, max: 5, from: 5, to: 5 },
};

const SCORE_WORDS = {
  1: "To work on",
  2: "To work on",
  3: "Getting there",
  4: "Nearly there",
  5: "On target",
};

export function MeasureRow({ measure }: { measure: Measure }) {
  const { key, value, unit, score, target, note } = measure;
  const { name, min, max, from, to } = SCALES[key];
  // Kept a little inside the ends, so nothing is cut off there.
  const at = (n: number) => 2 + ((Math.min(max, Math.max(min, n)) - min) / (max - min)) * 96;
  return (
    <li>
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-xl font-bold">{name}</h3>
        {score !== null && <p className="font-semibold">{SCORE_WORDS[score]}</p>}
      </div>
      <p className="mt-1">
        {value === null ? (
          <span className="text-muted">Not measured</span>
        ) : (
          <>
            <span className="text-5xl leading-none font-bold tabular-nums">{value}</span>{" "}
            <span className="text-muted">{unit}</span>
          </>
        )}
      </p>
      {value !== null && (
        <div className="relative mt-2 h-8" aria-hidden="true">
          <span className="absolute inset-x-0 top-3.5 h-1 bg-ink" />
          <span
            className="absolute top-1 h-6 rounded-md border-2 border-ink bg-sky"
            style={{ left: `${at(from) - 2}%`, width: `${at(to) - at(from) + 4}%` }}
          />
          <span
            className="absolute top-0 h-8 w-2.5 -translate-x-1/2 rounded-full border-2 border-white bg-ink"
            style={{ left: `${at(value)}%` }}
          />
        </div>
      )}
      <p className="mt-1 text-base text-muted">Practice target: {target}</p>
      {note && <p className="text-base text-muted">{note}</p>}
    </li>
  );
}
