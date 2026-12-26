import { EMPTY_SPACE_SECONDS } from "./targets.ts";

export const SENTENCE_END = /[.?!।]["'”’)]*$/u;

const HARD_FILLERS = new Set("um umm uh uhh uhm erm er ah ahh hmm hm mm mhm".split(" "));
const SOFT_FILLERS = new Set(["like", "basically", "literally", "actually"]);
const SOFT_PHRASES = new Set(["you know", "i mean", "sort of", "kind of"]);

export type Filler = "hard" | "soft";

/** Lower case with the punctuation removed, so "Um," and "um" are the same word. */
export function cleanWord(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}']/gu, "");
}

export function isHardFiller(text: string): boolean {
  return HARD_FILLERS.has(cleanWord(text));
}

export function markFillers<W extends { text: string }>(words: W[]): (W & { filler?: Filler })[] {
  const clean = words.map((word) => cleanWord(word.text));
  const inPhrase = (i: number) =>
    SOFT_PHRASES.has(`${clean[i]} ${clean[i + 1]}`) ||
    SOFT_PHRASES.has(`${clean[i - 1]} ${clean[i]}`);
  return words.map((word, i) => {
    if (HARD_FILLERS.has(clean[i]!)) return { ...word, filler: "hard" };
    if (SOFT_FILLERS.has(clean[i]!) || inPhrase(i)) return { ...word, filler: "soft" };
    return { ...word };
  });
}

/** What the speaker meant to say, which is what clarity is judged on. */
export function withoutFillers(words: { text: string }[]): string {
  return words
    .filter((word) => !isHardFiller(word.text))
    .map((word) => word.text)
    .join(" ");
}

/**
 * For each word, the seconds of empty space before it, or null when there is none worth showing.
 * Empty means no words were heard. It can be silence or a sound Saaras left out, and I can't tell
 * which, so it is shown as it is and never counted as a filler.
 */
export function emptySpaces(
  words: { text: string; start: number; end: number }[],
): (number | null)[] {
  return words.map((word, i) => {
    const before = words[i - 1];
    if (!before || SENTENCE_END.test(before.text)) return null;
    const gap = word.start - before.end;
    return gap >= EMPTY_SPACE_SECONDS - 1e-6 ? gap : null;
  });
}
