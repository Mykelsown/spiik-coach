import { Screen } from "../components/ui.tsx";

export type StepText<Step extends string> = { step: Step; text: string }[];

type Props<Step extends string> = { title: string; steps: StepText<Step>; current: Step | null };

/** Every step here is reported by the server as it starts. Nothing is on a fake timer. */
export function WorkingScreen<Step extends string>({ title, steps, current }: Props<Step>) {
  const at = steps.findIndex(({ step }) => step === current);
  return (
    <Screen title={title}>
      <ol className="flex flex-col gap-5 text-lg" aria-live="polite">
        {steps.map(({ step, text }, i) => (
          <li
            key={step}
            aria-current={i === at ? "step" : undefined}
            className={`flex items-center gap-4 ${i === at ? "font-bold" : "text-muted"}`}
          >
            <span
              aria-hidden="true"
              className={`size-4 shrink-0 rounded-full ${
                i < at ? "bg-leaf" : i === at ? "animate-pulse bg-marigold-deep" : "bg-line"
              }`}
            />
            {text}
            {i < at && <span className="sr-only">, done</span>}
          </li>
        ))}
      </ol>
    </Screen>
  );
}
