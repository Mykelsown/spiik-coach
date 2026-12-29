/** Checks that a sentence in the talk comes from what the speaker said. Plain code, no model. */

/** Words that any sentence can have, so sharing one proves nothing. */
const COMMON = new Set(
  `a about above after again all also am an and any are as at be because been before being but by can
  could did do does down during each every for from get go going good had has have he hello her here
  hi him his how i if in into is it its just like make many me more morning most much my myself no not
  now of on one only or other our out over own please really say she should so some such talk tell
  than thank thanks that the their them then there these they this those through to today too up us
  very want wants was we were what when where which who why will with would you your yours`.split(
    /\s+/,
  ),
);

const wordsOf = (text: string): string[] => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** True for two forms of one word, such as "repair" and "repairing", or "study" and "studies". */
function sameWord(a: string, b: string): boolean {
  if (a === b) return true;
  const shared = Math.min(a.length, b.length, 5) - (Math.min(a.length, b.length) >= 5 ? 1 : 0);
  return shared >= 3 && a.slice(0, shared) === b.slice(0, shared);
}

/** True when at least half of the telling words in `text` are in the idea too. */
export function fromIdea(text: string, idea: string): boolean {
  const said = wordsOf(idea);
  const telling = wordsOf(text).filter((word) => word.length > 1 && !COMMON.has(word));
  // "Good morning" has no telling words. It stays only if they said it.
  if (telling.length === 0) {
    const words = wordsOf(text);
    return words.length > 0 && ` ${said.join(" ")} `.includes(` ${words.join(" ")} `);
  }
  const found = telling.filter((word) => said.some((other) => sameWord(word, other)));
  return found.length >= telling.length / 2;
}

/** The speaker's introduction, such as "Hello, my name is Michael.", or null if they gave none. */
export function introductionIn(idea: string): { name: string; sentence: string } | null {
  const name = /\b[Mm]y name is (\p{Lu}[\p{L}'-]+(?: \p{Lu}[\p{L}'-]+)*)/u.exec(idea)?.[1];
  if (!name) return null;
  const greeting = /^\s*(hello|hi|namaste|good (?:morning|afternoon|evening))\b/i.exec(idea)?.[1];
  return { name, sentence: greeting ? `${greeting}, my name is ${name}.` : `My name is ${name}.` };
}

export const sentencesOf = (text: string): string[] =>
  text
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);

/** Drops the sentences that the speaker never said. */
export const keepWhatWasSaid = (text: string, idea: string): string =>
  sentencesOf(text)
    .filter((sentence) => fromIdea(sentence, idea))
    .join(" ");
