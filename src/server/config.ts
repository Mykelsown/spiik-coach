export type Config = {
  mode: "mock" | "real";
  apiKey: string | null;
  port: number;
  talksPerHour: number;
  dailyTalkLimit: number;
  /** The header a host puts the visitor's address in. Null when there is no proxy in front. */
  visitorHeader: string | null;
  /** This server's own address on the web. Render sets it. */
  publicUrl: string | null;
  /** Until when the server keeps itself from going to sleep. Null lets it sleep. */
  keepAwakeUntil: Date | null;
};

function wholeNumber(env: NodeJS.ProcessEnv, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  if (!/^[1-9]\d*$/.test(raw)) throw new Error(`${name} must be a whole number above 0.`);
  return Number(raw);
}

function dateFrom(env: NodeJS.ProcessEnv, name: string): Date | null {
  const raw = env[name]?.trim();
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) throw new Error(`${name} must be a date, like 2027-01-15.`);
  return date;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const mode = env.SARVAM_MODE?.trim() || "mock";
  if (mode !== "mock" && mode !== "real") {
    throw new Error("SARVAM_MODE must be mock or real.");
  }
  const apiKey = env.SARVAM_API_KEY?.trim() || null;
  if (mode === "real" && !apiKey) {
    throw new Error("SARVAM_MODE is real but SARVAM_API_KEY is empty. Add the key to .env.");
  }
  return {
    mode,
    apiKey,
    port: wholeNumber(env, "PORT", 3000),
    talksPerHour: wholeNumber(env, "TALKS_PER_HOUR", 5),
    dailyTalkLimit: wholeNumber(env, "DAILY_TALK_LIMIT", 200),
    visitorHeader: env.VISITOR_HEADER?.trim().toLowerCase() || null,
    publicUrl: env.RENDER_EXTERNAL_URL?.trim() || null,
    keepAwakeUntil: dateFrom(env, "KEEP_AWAKE_UNTIL"),
  };
}
