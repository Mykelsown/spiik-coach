/**
 * Every threshold in one place. These are my first guesses, so the page calls them practice
 * targets and never facts.
 */

/** Hard fillers and long pauses, per minute. The first row that fits gives the score. */
export const FILLERS_UP_TO = [
  { score: 5, max: 1 },
  { score: 4, max: 3 },
  { score: 3, max: 5 },
  { score: 2, max: 8 },
] as const;

export const PAUSES_UP_TO = [
  { score: 5, max: 0 },
  { score: 4, max: 0.5 },
  { score: 3, max: 1 },
  { score: 2, max: 2 },
] as const;

/** Words a minute. */
export const PACE_WITHIN = [
  { score: 5, min: 110, max: 160 },
  { score: 4, min: 100, max: 165 },
  { score: 3, min: 85, max: 180 },
  { score: 2, min: 70, max: 200 },
] as const;

export const LONG_PAUSE_SECONDS = 3;
/** From here up, a gap inside a sentence is shown on the page as an empty space. */
export const EMPTY_SPACE_SECONDS = 0.5;
export const FEWEST_WORDS_FOR_PACE = 5;

/**
 * True until a clip of my own with five ums shows that Saaras returns at least 4 of them.
 * `npm run probe:fillers` is that check.
 */
export const FILLERS_ARE_AN_ESTIMATE = true;

export const TARGETS = {
  fillers: "1 or fewer a minute",
  pace: "110 to 160 words a minute",
  pauses: "no gaps of 3 seconds or more inside a sentence",
  clarity: "one clear point, easy to repeat",
};
