import { Title } from "../components/ui.tsx";
import { MurmurLine } from "../components/VoiceLine.tsx";

export type StepText<Step extends string> = { step: Step; text: string }[];

type Props<Step extends string> = {
  title: string;
  steps: StepText<Step>;
  current: Step | null;
  /** True while the work is on Hindi. */
  hangs: boolean;
};

/** Every step here is reported by the server as it starts. Nothing is on a fake timer. */
export function WorkingScreen<Step extends string>(props: Props<Step>) {
  const { title, steps, current, hangs } = props;
  const at = steps.findIndex(({ step }) => step === current);
  return (
    <div className="flex flex-1 flex-col gap-10 lg:pt-10">
      <Title>{title}</Title>
      <MurmurLine hangs={hangs} />
      <ol className="flex flex-col gap-3 text-2xl" aria-live="polite">
        {steps.map(({ step, text }, i) => (
          <li
            key={step}
            aria-current={i === at ? "step" : undefined}
            className={i === at ? "font-bold" : i < at ? "" : "text-muted"}
          >
            {text}
            {i < at && <span className="font-semibold">, done</span>}
          </li>
        ))}
      </ol>
      <p>Usually 10 to 20 seconds. A slow connection takes longer.</p>
    </div>
  );
}
