import type { Measure } from "../../shared/types.ts";

const NAMES: Record<Measure["key"], string> = {
  fillers: "Filler words",
  pace: "Pace",
  pauses: "Long pauses",
  clarity: "Clarity",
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
  return (
    <li className="border-t border-line py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-bold">{NAMES[key]}</h3>
        <p className="text-right">
          {value === null ? (
            <span className="text-muted">Not measured</span>
          ) : (
            <>
              <span className="text-2xl font-bold tabular-nums">{value}</span>{" "}
              <span className="text-muted">{unit}</span>
            </>
          )}
        </p>
      </div>
      {score !== null && (
        <div className="mt-2 flex items-center gap-3">
          <div className="flex flex-1 gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((step) => (
              <span
                key={step}
                className={`h-2 flex-1 rounded-full ${step <= score ? "bg-leaf" : "bg-line"}`}
              />
            ))}
          </div>
          <p className="w-28 text-right text-sm font-semibold">{SCORE_WORDS[score]}</p>
        </div>
      )}
      <p className="mt-2 text-sm text-muted">Practice target: {target}</p>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
    </li>
  );
}
