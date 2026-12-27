import type { Config } from "./config.ts";

const HOUR_MS = 60 * 60 * 1000;

export type Refusal = "limit" | "daily-limit";
type Limits = Pick<Config, "talksPerHour" | "dailyTalkLimit">;

/**
 * Counts recordings so that strangers can't use up my credits. Addresses are kept in memory for
 * an hour at most, and all counts start again when the server restarts.
 */
export function createLimiter(limits: Limits, now: () => number = Date.now) {
  const recent = new Map<string, number[]>(); // visitor -> when their recordings came in
  let day = "";
  let today = 0;

  return {
    /** Counts one recording, or says why it can't be taken. */
    take(visitor: string): Refusal | null {
      const time = now();
      const date = new Date(time).toISOString().slice(0, 10);
      if (date !== day) [day, today] = [date, 0];
      for (const [key, times] of recent) {
        const kept = times.filter((at) => time - at < HOUR_MS);
        if (kept.length > 0) recent.set(key, kept);
        else recent.delete(key);
      }
      const times = recent.get(visitor) ?? [];
      if (times.length >= limits.talksPerHour) return "limit";
      if (today >= limits.dailyTalkLimit) return "daily-limit";
      recent.set(visitor, [...times, time]);
      today++;
      return null;
    },

    /** Undoes one count, for a recording that failed through no fault of the speaker. */
    giveBack(visitor: string): void {
      const times = recent.get(visitor);
      if (!times?.length) return;
      times.pop();
      today = Math.max(0, today - 1);
    },
  };
}
