// One real call each to Prism and to 105B with a JSON schema. Usage: npm run probe:models
import { sarvamPost } from "../src/server/sarvam/http.ts";
import { realCallOptions } from "./probe-common.ts";

const options = realCallOptions();
const talk =
  "I want to open a phone repair shop near my college. Students break phones often and the nearest shop is far. I will start with screens and batteries.";

const calls = {
  prism: sarvamPost(
    "/v2/systemone",
    () => ({
      model: "sarvam-prism",
      state: talk,
      questions: {
        clarity: {
          type: "score",
          instructions:
            "How clear is the main point of this short talk to someone hearing it once?",
          criteria: [
            "I can't tell what the point is",
            "There is a topic, but no clear point",
            "There is a point, but I have to work to find it",
            "The point is clear, with some drift",
            "One clear point, easy to repeat to someone else",
          ],
        },
      },
    }),
    options,
  ),
  "105b with a schema": sarvamPost(
    "/v2/chat/completions",
    () => ({
      model: "sarvam-105b",
      reasoning_effort: "low",
      max_tokens: 3000,
      messages: [
        { role: "system", content: "Give this talk a title and three cues of 3 to 6 words." },
        { role: "user", content: talk },
      ],
      response_format: {
        type: "json_schema",
        json_schema: {
          name: "talk_cues",
          strict: true,
          schema: {
            type: "object",
            properties: {
              title: { type: "string" },
              cues: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 3 },
            },
            required: ["title", "cues"],
            additionalProperties: false,
          },
        },
      },
    }),
    options,
  ),
};

for (const [name, call] of Object.entries(calls)) {
  console.log(`\n${name}`);
  try {
    console.log(JSON.stringify(await call, null, 2));
  } catch (error) {
    console.log(`failed: ${String(error)}`);
    process.exitCode = 1;
  }
}
