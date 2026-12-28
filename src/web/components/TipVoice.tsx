import { useEffect, useRef, useState } from "react";
import { fetchTipVoice } from "../api.ts";

type State = "idle" | "loading" | "playing" | "ready" | "expired" | "failed";

const LABELS: Record<Exclude<State, "expired">, string> = {
  idle: "Hear it in Hindi",
  loading: "Getting the voice…",
  playing: "Stop",
  ready: "Play it now",
  failed: "Try the voice again",
};

/** Reads the tip aloud. Nothing is fetched until the first tap, because each voice costs credits. */
export function TipVoice({ talkId }: { talkId: string }) {
  const [state, setState] = useState<State>("idle");
  const audio = useRef<HTMLAudioElement | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      request.current?.abort();
      if (!audio.current) return;
      audio.current.pause();
      URL.revokeObjectURL(audio.current.src);
    },
    [],
  );

  async function play(voice: HTMLAudioElement) {
    try {
      voice.currentTime = 0;
      await voice.play();
      setState("playing");
    } catch (error) {
      // Some phones only allow sound straight after a tap, and the voice took a moment to come.
      const needsTap = error instanceof DOMException && error.name === "NotAllowedError";
      setState(needsTap ? "ready" : "failed");
    }
  }

  async function onTap() {
    if (state === "playing") {
      audio.current?.pause();
      setState("idle");
      return;
    }
    if (audio.current) return play(audio.current);

    setState("loading");
    const { signal } = (request.current = new AbortController());
    try {
      const sound = await fetchTipVoice(talkId, signal);
      if (signal.aborted) return;
      if (!sound) return setState("expired");
      const voice = new Audio(URL.createObjectURL(sound));
      voice.onended = () => setState("idle");
      audio.current = voice;
      await play(voice);
    } catch {
      if (!signal.aborted) setState("failed");
    }
  }

  return (
    <div className="mt-4">
      {state !== "expired" && (
        <button
          type="button"
          onClick={() => void onTap()}
          disabled={state === "loading"}
          className="min-h-12 rounded-b-3xl border-t-8 border-ink bg-ink px-6 pt-1 pb-3 text-lg font-bold text-white transition-colors hover:border-[#45235a] hover:bg-[#45235a] disabled:border-muted disabled:bg-muted"
        >
          {LABELS[state]}
        </button>
      )}
      <p role="status" className="text-base">
        {state === "failed" && <span className="mt-2 block">The voice didn't come through.</span>}
        {state === "expired" &&
          "The voice is only kept for 10 minutes. You can still read the tip."}
      </p>
    </div>
  );
}
