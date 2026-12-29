import { SarvamError, sarvamPost, type HttpOptions } from "./http.ts";

export type Question<T> = {
  name: string;
  /** Every field is text, text that may be empty, or a list of exactly `items` texts. */
  fields: Record<string, "text" | "maybe-empty" | { items: number }>;
  instructions: string;
  /** What the speaker said, and anything measured from it. Sent as data, apart from the rules. */
  data: object;
  /** Returns null when the answer breaks a rule that the schema can't hold. */
  read: (answer: Record<string, unknown>) => T | null;
};

const TRIES = 3;

// 105B sometimes stops halfway through the JSON and prints blank lines until it hits this limit.
// A good answer took under 200 tokens in my tests, so a low limit makes a bad one fail quickly.
const MAX_TOKENS = 800;

function schemaFor(fields: Question<unknown>["fields"]) {
  const properties = Object.entries(fields).map(([name, kind]) => [
    name,
    kind === "text"
      ? { type: "string", minLength: 1 }
      : kind === "maybe-empty"
        ? { type: "string" }
        : {
            type: "array",
            items: { type: "string", minLength: 1 },
            minItems: kind.items,
            maxItems: kind.items,
          },
  ]);
  return {
    type: "object",
    properties: Object.fromEntries(properties),
    required: Object.keys(fields),
    additionalProperties: false,
  };
}

function readAnswer(answer: unknown): Record<string, unknown> | null {
  const choice = (
    answer as { choices?: { finish_reason?: unknown; message?: { content?: unknown } }[] } | null
  )?.choices?.[0];
  // "length" means it ran out of room, so the JSON is cut off.
  if (choice?.finish_reason === "length" || typeof choice?.message?.content !== "string") {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(choice.message.content);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Asks Sarvam 105B for JSON in a fixed shape. A wrong answer is asked for again. */
export async function askForJson<T>(question: Question<T>, options: HttpOptions): Promise<T> {
  const { name, fields, instructions, data, read } = question;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const answer = await sarvamPost(
      "/v2/chat/completions",
      () => ({
        model: "sarvam-105b",
        reasoning_effort: "low",
        max_tokens: MAX_TOKENS,
        messages: [
          { role: "system", content: instructions },
          { role: "user", content: JSON.stringify(data) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name, strict: true, schema: schemaFor(fields) },
        },
      }),
      options,
    );
    const parsed = readAnswer(answer);
    const value = parsed && read(parsed);
    if (value) return value;
  }
  throw new SarvamError("bad-answer", 200, `105B gave no usable ${name}`);
}
