import type { Config } from "./config.ts";

/** Render puts a free service to sleep after 15 minutes without a request from outside. */
const EVERY_MS = 10 * 60 * 1000;

type Tools = { fetch?: typeof fetch; now?: () => number };

/**
 * Asks for this server's own public address every 10 minutes, so it stays awake. It stops at the
 * end date, because all my free services on Render share 750 hours a month and one that never
 * sleeps uses nearly all of them.
 */
export function keepAwake(
  { publicUrl, keepAwakeUntil }: Pick<Config, "publicUrl" | "keepAwakeUntil">,
  { fetch: doFetch = fetch, now = Date.now }: Tools = {},
): void {
  if (!publicUrl || !keepAwakeUntil || now() >= keepAwakeUntil.getTime()) return;
  console.log(`staying awake until ${keepAwakeUntil.toISOString()}`);

  const timer = setInterval(async () => {
    if (now() >= keepAwakeUntil.getTime()) {
      clearInterval(timer);
      console.log("the keep-awake end date has passed, so the server can sleep again");
      return;
    }
    try {
      const res = await doFetch(new URL("/api/health", publicUrl), {
        signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) console.error(`keep-awake ping got ${res.status}`);
    } catch {
      console.error("keep-awake ping got no answer"); // the next one may still get through
    }
  }, EVERY_MS);
  timer.unref();
}
