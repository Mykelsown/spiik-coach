import { HeroLine } from "../components/HeroLine.tsx";
import { Actions, MainButton, Title } from "../components/ui.tsx";

const STEPS = [
  { name: "Tell me your idea in Hindi.", detail: "30 seconds is enough." },
  { name: "Get a short English talk.", detail: "It's your idea, in words that are easy to say." },
  { name: "Say it, then say it better.", detail: "See your ums, your pace and one thing to fix." },
];

export function LanguageScreen({ onPick }: { onPick: () => void }) {
  return (
    <div className="home flex flex-1 flex-col">
      <HeroLine />
      <div className="bleed flex flex-1 flex-col bg-sky pt-2 lg:grid lg:grid-cols-2 lg:gap-16 lg:bg-transparent lg:pt-6 lg:pb-14">
        <div className="flex flex-col gap-3 lg:pr-6">
          <Title>Say it first in the language you think in.</Title>
          <p className="text-xl">
            Then I'll help you say it in English, and show you how you sounded.
          </p>
        </div>
        <div className="contents lg:flex lg:flex-col-reverse lg:justify-end lg:gap-8">
          <ol className="mt-8 mb-6 flex flex-col gap-4 lg:m-0">
            {STEPS.map(({ name, detail }) => (
              <li key={name} className="border-t-2 border-ink/30 pt-3">
                <p className="text-xl font-bold">{name}</p>
                <p>{detail}</p>
              </li>
            ))}
          </ol>
          <Actions>
            <MainButton onClick={onPick}>
              <span className="flex flex-wrap items-baseline justify-center gap-x-3 leading-snug">
                <span lang="hi">हिंदी में शुरू करें</span>
                <span className="text-base font-semibold whitespace-nowrap">Start in Hindi</span>
              </span>
            </MainButton>
          </Actions>
        </div>
      </div>
    </div>
  );
}
