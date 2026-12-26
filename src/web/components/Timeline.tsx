import type { TalkResult } from "../../shared/types.ts";
import { countFillers } from "../compare.ts";

/**
 * The whole talk as one strip: where I spoke, where no words were heard and where each um landed.
 * `scaleSeconds` lets two tries share one scale.
 */
export function Timeline({ talk, scaleSeconds }: { talk: TalkResult; scaleSeconds?: number }) {
  const total = scaleSeconds ?? talk.durationSeconds;
  const fillers = countFillers(talk);
  return (
    <svg
      viewBox="0 0 600 56"
      preserveAspectRatio="none"
      className="h-12 w-full"
      role="img"
      aria-label={`Your talk over ${talk.durationSeconds} seconds, with ${fillers} ${fillers === 1 ? "um" : "ums"} marked`}
    >
      <rect
        x="0"
        y="35"
        width={(talk.durationSeconds / total) * 600}
        height="2"
        className="fill-line"
      />
      {talk.words.map((word, i) => {
        const x = (word.start / total) * 600;
        const width = Math.max(1.5, ((word.end - word.start) / total) * 600);
        return word.filler === "hard" ? (
          <rect key={i} x={x} y="4" width={Math.max(5, width)} height="48" className="fill-um" />
        ) : (
          <rect key={i} x={x} y="26" width={width} height="20" className="fill-leaf" />
        );
      })}
    </svg>
  );
}

export function TimelineKey() {
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-2.5 w-4 bg-leaf" /> speaking
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-4 w-1.5 bg-um" /> um or uh
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-0.5 w-4 bg-line" /> no words heard
      </li>
    </ul>
  );
}
