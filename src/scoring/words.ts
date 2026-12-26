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
