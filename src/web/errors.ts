import type { ErrorCode } from "../shared/types.ts";

/** resend: the same recording can go again. record: a new recording is needed. */
export type Problem = { title: string; body: string; next: "resend" | "record"; button: string };

export const PROBLEMS: Record<ErrorCode, Problem> = {
  "mic-refused": {
    title: "I can't hear you yet",
    body: "Allow the microphone from the icon beside the web address, and check that one is connected.",
    next: "record",
    button: "I've allowed it",
  },
  "too-short": {
    title: "That was very short",
    body: "Keep going for at least 10 seconds, so I have enough to work with.",
    next: "record",
    button: "Record again",
  },
  "no-speech": {
    title: "I didn't hear any words",
    body: "Move closer to the microphone and watch the bar move as you speak.",
    next: "record",
    button: "Record again",
  },
  "no-english": {
    title: "That didn't sound like English",
    body: "This part is your English practice. Use the three cues to help you start.",
    next: "record",
    button: "Record again",
  },
  busy: {
    title: "Lots of people are speaking right now",
    body: "Your recording is still here. Wait a few seconds, then send it again.",
    next: "resend",
    button: "Send it again",
  },
  "no-credits": {
    title: "Spiik is out of credits right now",
    body: "This isn't about your recording. Please come back a little later.",
    next: "resend",
    button: "Try again",
  },
  limit: {
    title: "You've practised a lot this hour",
    body: "There's a limit on talks each hour. Take a break and come back soon.",
    next: "resend",
    button: "Try again",
  },
  "daily-limit": {
    title: "Spiik is full for today",
    body: "There's a limit on talks each day, and today's is used up. Please come back tomorrow.",
    next: "resend",
    button: "Try again",
  },
  offline: {
    title: "The connection dropped",
    body: "Your recording is still here. Check your internet, then send it again.",
    next: "resend",
    button: "Send it again",
  },
  problem: {
    title: "Something went wrong on my side",
    body: "Your recording is still here, so you don't need to say it again yet.",
    next: "resend",
    button: "Send it again",
  },
};
