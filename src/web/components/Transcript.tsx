import { emptySpaces } from "../../scoring/words.ts";
import type { TalkWord } from "../../shared/types.ts";

/** An empty space is a dashed box with its length. Fillers get colour and an underline, so colour is never the only signal. */
export function Transcript({ words }: { words: TalkWord[] }) {
  const spaces = emptySpaces(words);
  return (
    <p className="text-lg leading-9">
      {words.map((word, i) => (
        <span key={i}>
          {spaces[i] !== null && spaces[i] !== undefined && (
            <>
              <span className="rounded border border-dashed border-muted px-2 text-sm whitespace-nowrap text-muted">
                <span className="sr-only">empty space, </span>
                {spaces[i].toFixed(1)} s
              </span>{" "}
            </>
          )}
          {word.filler === "hard" ? (
            <mark className="rounded bg-um-soft px-1 font-semibold text-um underline decoration-2 underline-offset-4">
              {word.text}
            </mark>
          ) : word.filler === "soft" ? (
            <span className="underline decoration-muted decoration-dotted decoration-2 underline-offset-4">
              {word.text}
            </span>
          ) : (
            word.text
          )}{" "}
        </span>
      ))}
    </p>
  );
}
