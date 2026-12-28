import type { TalkResult } from "../../shared/types.ts";
import { TipVoice } from "./TipVoice.tsx";

/** The one thing to work on. Its colour is yellow, because the tip is in Hindi. */
export function Tip({ result: { id, coaching, drill } }: { result: TalkResult }) {
  return (
    <section className="bleed bg-haldi py-8 lg:mx-0 lg:rounded-b-[2rem] lg:px-8">
      <h2 className="text-lg font-semibold">Your next thing to work on</h2>
      {coaching ? (
        <>
          <p lang="hi" className="mt-3 text-[1.625rem] leading-normal font-bold">
            {coaching.tipLocal}
          </p>
          <p className="mt-2 text-lg">{coaching.tipEnglish}</p>
          <TipVoice key={id} talkId={id} />
        </>
      ) : (
        <p className="mt-2 text-lg">
          I couldn't write your tip this time. Your numbers are still right, and this drill fits
          them.
        </p>
      )}
      <details className="mt-6 border-t-4 border-ink pt-2">
        <summary className="min-h-11 cursor-pointer py-2 text-lg font-bold">
          {drill.title}, {drill.minutes} minutes
        </summary>
        <ol className="mt-1 flex list-decimal flex-col gap-2 pl-6">
          {drill.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-3">{drill.why}</p>
      </details>
    </section>
  );
}
