import type { Word } from "../shared/types.ts";

export type HeardPiece = { start: number; transcript: string; words: Word[] };

/** Word times can come without punctuation. The transcript has it, if the two line up. */
function withPunctuation({ transcript, words }: HeardPiece): Word[] {
  const written = transcript.split(/\s+/).filter(Boolean);
  if (written.length !== words.length) return words;
  return words.map((word, i) => ({ ...word, text: written[i]! }));
}

/**
 * Joins the pieces of one talk. Sarvam counts time from the start of each piece, so every word
 * moves by its piece's own start. Without this, pace and pauses are wrong after the first piece.
 */
export function joinPieces(pieces: HeardPiece[]): Word[] {
  return pieces.flatMap((piece) =>
    withPunctuation(piece).map((word) => ({
      text: word.text,
      start: word.start + piece.start,
      end: word.end + piece.start,
    })),
  );
}
