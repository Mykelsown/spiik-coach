import { Actions, MainButton, Screen } from "../components/ui.tsx";

export function LanguageScreen({ onPick }: { onPick: () => void }) {
  return (
    <Screen title="Say it first in the language you think in.">
      <p className="text-lg text-muted">
        Then I'll help you say it in English, and show you how you sounded.
      </p>
      <ol className="flex flex-col gap-5 text-lg">
        <li>
          <p lang="hi" className="font-bold">
            अपनी बात हिंदी में कहिए
          </p>
          <p className="text-muted">Tell me your idea in Hindi. 30 seconds is enough.</p>
        </li>
        <li>
          <p className="font-bold">Get a short English talk</p>
          <p className="text-muted">It's your idea, in words that are easy to say aloud.</p>
        </li>
        <li>
          <p className="font-bold">Say it, then say it better</p>
          <p className="text-muted">See your ums, your pace and one thing to work on.</p>
        </li>
      </ol>
      <Actions>
        <p className="text-center font-semibold">I think in</p>
        <MainButton onClick={onPick}>
          <span lang="hi">हिंदी</span> (Hindi)
        </MainButton>
      </Actions>
    </Screen>
  );
}
