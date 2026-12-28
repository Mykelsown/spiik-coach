import type { Language } from "../shared/types.ts";
import type { SarvamClient } from "./sarvam/client.ts";

const TIP_LIFE_MS = 10 * 60 * 1000;

type Voice = { audio: Buffer; mime: string };
type Tip = { text: string; language: Language; expires: number; voice?: Promise<Voice> };

/**
 * Keeps each tip in memory for 10 minutes so it can be read aloud. The page asks for one by its
 * talk's id and can't send text, or strangers could use my credits as a free voice service.
 */
export function createTipStore(now: () => number = Date.now) {
  const tips = new Map<string, Tip>();

  function dropExpired() {
    for (const [id, tip] of tips) if (tip.expires <= now()) tips.delete(id);
  }

  return {
    add(id: string, text: string, language: Language): void {
      dropExpired();
      tips.set(id, { text, language, expires: now() + TIP_LIFE_MS });
    },

    /** Null when there is no such tip, or it is too old. Each tip is paid for once at most. */
    async voice(id: string, client: SarvamClient): Promise<Voice | null> {
      dropExpired();
      const tip = tips.get(id);
      if (!tip) return null;
      tip.voice ??= client.speak(tip.text, tip.language).then(({ audioBase64, mime }) => ({
        audio: Buffer.from(audioBase64, "base64"),
        mime,
      }));
      try {
        return await tip.voice;
      } catch (error) {
        tip.voice = undefined; // so the next tap can try again
        throw error;
      }
    },
  };
}
