export type SarvamErrorKind = "bad-request" | "no-credits" | "bad-key" | "busy" | "bad-answer";

/** Carries the reason a Sarvam call failed. Never holds the key or a transcript. */
export class SarvamError extends Error {
  constructor(
    readonly kind: SarvamErrorKind,
    readonly status: number | null,
    message: string,
  ) {
    super(message);
    this.name = "SarvamError";
  }
}

export type HttpOptions = {
  apiKey: string;
  fetch?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  timeoutMs?: number;
};

const BASE_URL = "https://api.sarvam.ai";
const RETRY_WAITS_MS = [1000, 2000, 4000];
const MAX_WAIT_MS = 15_000;
const RETRY_STATUSES = new Set([429, 500, 502, 503]);

function kindFor(status: number): SarvamErrorKind {
  if (status === 402) return "no-credits";
  if (status === 401 || status === 403) return "bad-key";
  if (RETRY_STATUSES.has(status)) return "busy";
  return "bad-request";
}

/** Reads Retry-After, which can be a number of seconds or a date. */
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
  if (!header) return null;
  const seconds = Number(header);
  const ms = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(header) - now;
  return Number.isFinite(ms) ? Math.min(Math.max(ms, 0), MAX_WAIT_MS) : null;
}

async function errorCode(res: Response): Promise<string> {
  // The full message could echo what was sent, so only the short code is kept.
  const body = (await res.json().catch(() => null)) as { error?: { code?: unknown } } | null;
  const code = body?.error?.code;
  return typeof code === "string" && /^[\w.-]{1,60}$/.test(code) ? code : "no code given";
}

/**
 * Sends one request to Sarvam and returns the JSON. Busy answers are tried again up to 3 times.
 * `makeBody` runs once per try, because a form body can only be sent once.
 */
export async function sarvamPost(
  path: string,
  makeBody: () => FormData | object,
  options: HttpOptions,
): Promise<unknown> {
  const doFetch = options.fetch ?? fetch;
  const sleep = options.sleep ?? ((ms) => new Promise<void>((done) => setTimeout(done, ms)));

  for (let attempt = 0; ; attempt++) {
    const body = makeBody();
    const isForm = body instanceof FormData;
    let res: Response | null = null;
    let text: string | null = null;
    try {
      res = await doFetch(BASE_URL + path, {
        method: "POST",
        headers: {
          "api-subscription-key": options.apiKey,
          ...(isForm ? {} : { "Content-Type": "application/json" }),
        },
        body: isForm ? body : JSON.stringify(body),
        signal: AbortSignal.timeout(options.timeoutMs ?? 60_000),
      });
      if (res.ok) text = await res.text();
    } catch {
      // No answer, or only half of one: a dropped connection or a timeout. Treated as busy.
    }

    if (res?.ok && text !== null) {
      try {
        return JSON.parse(text);
      } catch {
        throw new SarvamError("bad-answer", res.status, `${path} did not return JSON`);
      }
    }

    const kind = res && !res.ok ? kindFor(res.status) : "busy";
    const wait = RETRY_WAITS_MS[attempt];
    if (kind !== "busy" || wait === undefined) {
      const reason =
        res && !res.ok ? `${res.status} (${await errorCode(res)})` : "the connection dropped";
      throw new SarvamError(kind, res?.status ?? null, `${path} failed: ${reason}`);
    }
    await sleep(retryAfterMs(res?.headers.get("Retry-After") ?? null) ?? wait);
  }
}
