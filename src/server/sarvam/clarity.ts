import { SarvamError, sarvamPost, type HttpOptions } from "./http.ts";

export type Clarity = { level: 1 | 2 | 3 | 4 | 5; confidence: number };

const QUESTION = {
  type: "score",
  instructions: "How clear is the main point of this short talk to someone hearing it once?",
  criteria: [
    "I can't tell what the point is",
    "There is a topic, but no clear point",
    "There is a point, but I have to work to find it",
    "The point is clear, with some drift",
    "One clear point, easy to repeat to someone else",
  ],
};

/** Asks Sarvam Prism to place the talk on the five levels above. */
export async function askForClarity(transcript: string, options: HttpOptions): Promise<Clarity> {
  const answer = await sarvamPost(
    "/v2/systemone",
    () => ({ model: "sarvam-prism", state: transcript, questions: { clarity: QUESTION } }),
    options,
  );
  const clarity = (
    answer as { answers?: { clarity?: { score?: unknown; confidence?: unknown } } } | null
  )?.answers?.clarity;
  const { score, confidence } = clarity ?? {};
  if (typeof score !== "number" || !(score >= 0 && score <= 4) || typeof confidence !== "number") {
    throw new SarvamError("bad-answer", 200, "/v2/systemone gave no usable clarity score");
  }
  // Prism counts from 0 and can land between two levels, like 3.8.
  return { level: (Math.round(score) + 1) as Clarity["level"], confidence };
}
