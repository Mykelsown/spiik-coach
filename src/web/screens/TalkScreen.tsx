import type { EnglishTalk } from "../../shared/types.ts";
import { Actions, MainButton, QuietButton, Split, Title } from "../components/ui.tsx";

type Props = { talk: EnglishTalk; onReady: () => void; onRestart: () => void };

const SHORT_TALK_WORDS = 25;

export function TalkScreen({ talk, onReady, onRestart }: Props) {
  const words = `${talk.opening} ${talk.middle} ${talk.close}`.split(/\s+/).filter(Boolean).length;
  const short = words < SHORT_TALK_WORDS;
  return (
    <Split
      left={
        <>
          <Title>{talk.title}</Title>
          <p className="text-lg">
            {short
              ? "This is everything you said, in English. For a fuller talk, say your idea again and add why it matters and what you want next."
              : "This is your idea in English. Read it once or twice, then say it in your own way."}
          </p>
          <QuietButton onClick={onRestart}>
            {short ? "Say my idea again" : "That's not what I meant"}
          </QuietButton>
        </>
      }
      right={
        <>
          <div className="flex flex-col gap-5">
            <Part name="Opening" text={talk.opening} />
            <Part name="Middle" text={talk.middle} />
            <Part name="Close" text={talk.close} />
          </div>
          <Actions>
            <MainButton onClick={onReady}>
              <span>I'm ready to say it</span>
            </MainButton>
          </Actions>
        </>
      }
    />
  );
}

function Part({ name, text }: { name: string; text: string }) {
  if (!text) return null; // a very short idea can fill fewer than three parts
  return (
    <div>
      <h2 className="text-base font-semibold text-muted">{name}</h2>
      <p className="ruled text-[1.25rem] font-medium">{text}</p>
    </div>
  );
}
