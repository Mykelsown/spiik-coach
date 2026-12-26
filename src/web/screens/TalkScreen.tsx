import type { EnglishTalk } from "../../shared/types.ts";
import { Actions, MainButton, QuietButton, Screen } from "../components/ui.tsx";

type Props = { talk: EnglishTalk; onReady: () => void; onRestart: () => void };

export function TalkScreen({ talk, onReady, onRestart }: Props) {
  return (
    <Screen title={talk.title}>
      <p className="text-muted">
        This is your idea in English. Read it once or twice, then say it in your own way.
      </p>
      <div className="flex flex-col gap-5 rounded-2xl bg-card p-5 text-lg leading-relaxed">
        <Part name="Opening" text={talk.opening} />
        <Part name="Middle" text={talk.middle} />
        <Part name="Close" text={talk.close} />
      </div>
      <Actions>
        <MainButton onClick={onReady}>I'm ready to say it</MainButton>
        <QuietButton onClick={onRestart}>That's not what I meant</QuietButton>
      </Actions>
    </Screen>
  );
}

function Part({ name, text }: { name: string; text: string }) {
  if (!text) return null; // a very short idea can fill fewer than three parts
  return (
    <div>
      <h2 className="text-sm font-bold text-leaf">{name}</h2>
      <p>{text}</p>
    </div>
  );
}
