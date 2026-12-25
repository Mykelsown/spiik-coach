/** A finished recording, already cut into pieces that Sarvam accepts. */
export type Piece = { wav: Blob; start: number }; // start is in seconds
export type Recording = { seconds: number; pieces: Piece[] };
