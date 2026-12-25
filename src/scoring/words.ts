const HARD_FILLERS = new Set("um umm uh uhh uhm erm er ah ahh hmm hm mm mhm".split(" "));

/** Lower case with the punctuation removed, so "Um," and "um" are the same word. */
export function cleanWord(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{M}\p{N}']/gu, "");
}

export function isHardFiller(text: string): boolean {
  return HARD_FILLERS.has(cleanWord(text));
}
