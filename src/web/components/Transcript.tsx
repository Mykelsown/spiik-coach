import type { TalkWord } from "../../shared/types.ts";

/** Fillers get colour and an underline, so colour is never the only signal. */
export function Transcript({ words }: { words: TalkWord[] }) {
  return (
    <p className="text-lg leading-9">
      {words.map((word, i) => (
        <span key={i}>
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
