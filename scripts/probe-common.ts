import { existsSync } from "node:fs";
import type { HttpOptions } from "../src/server/sarvam/http.ts";

/** The probes always make real calls, so they need the key whatever SARVAM_MODE says. */
export function realCallOptions(): HttpOptions {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    console.error("SARVAM_API_KEY is empty. Add it to .env, then run this again.");
    process.exit(1);
  }
  return { apiKey };
}

export function speechForm(wav: Uint8Array<ArrayBuffer>, fields: Record<string, string>): FormData {
  const form = new FormData();
  form.append("file", new Blob([wav], { type: "audio/wav" }), "speech.wav");
  for (const [name, value] of Object.entries(fields)) form.append(name, value);
  return form;
}
