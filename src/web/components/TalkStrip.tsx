import { emptySpaces } from "../../scoring/words.ts";
import type { TalkResult } from "../../shared/types.ts";
import { countFillers } from "../compare.ts";

/**
 * The whole talk on one line: words stand on it, ums fall through it, and it breaks where no words
 * were heard inside a sentence. `scaleSeconds` lets two tries share one scale.
 */
export function TalkStrip({ talk, scaleSeconds }: { talk: TalkResult; scaleSeconds?: number }) {
  const total = scaleSeconds ?? talk.durationSeconds;
  const at = (seconds: number) => `${(Math.min(seconds, total) / total) * 100}%`;
  const fillers = countFillers(talk);
  const spaces = emptySpaces(talk.words);
  return (
    <div
      role="img"
      aria-label={`Your talk over ${talk.durationSeconds} seconds, with ${fillers} ${fillers === 1 ? "um" : "ums"} marked`}
      className="reveal relative h-28 sm:h-36"
    >
      <span
        className="absolute left-0 top-[60%] h-1.5 bg-ink"
        style={{ width: at(talk.durationSeconds) }}
      />
      {talk.words.map((word, i) => {
        const space = spaces[i];
        const width = at(word.end - word.start);
        return (
          <span key={i}>
            {typeof space === "number" && (
              <span
                className="absolute top-[60%] h-1.5 bg-sky"
                style={{ left: at(word.start - space), width: at(space) }}
              />
            )}
            {word.filler === "hard" ? (
              <span
                className="absolute top-[60%] h-[40%] min-w-2 rounded-b-full bg-rani"
                style={{ left: at(word.start), width }}
              />
            ) : (
              <span
                className="absolute bottom-[40%] h-[45%] min-w-0.5 rounded-t-sm bg-ink"
                style={{ left: at(word.start), width }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}

export function TalkStripKey() {
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-1 text-base">
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-4 w-3 rounded-t-sm bg-ink" /> your words
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="h-4 w-2 rounded-b-full bg-rani" /> um or uh
      </li>
      <li className="flex items-center gap-2">
        <span aria-hidden="true" className="flex gap-2">
          <span className="h-1.5 w-2 bg-ink" />
          <span className="h-1.5 w-2 bg-ink" />
        </span>{" "}
        no words heard
      </li>
    </ul>
  );
}
