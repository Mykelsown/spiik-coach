import type { ErrorCode } from "../../shared/types.ts";
import { Actions, MainButton, Split, Title } from "../components/ui.tsx";
import { PROBLEMS } from "../errors.ts";

type Props = { code: ErrorCode; onResend: () => void; onRecord: () => void };

export function ProblemScreen({ code, onResend, onRecord }: Props) {
  const problem = PROBLEMS[code];
  return (
    <>
      {/* The line, broken for now. */}
      <div aria-hidden="true" className="bleed mb-8 flex items-start gap-10 px-0">
        <span className="h-3 w-3/5 rounded-r-full bg-ink" />
        <span className="mt-5 h-3 flex-1 rounded-l-full bg-ink" />
      </div>
      <Split
        left={<Title>{problem.title}</Title>}
        right={
          <>
            <p className="text-xl">{problem.body}</p>
            <Actions>
              <MainButton onClick={problem.next === "resend" ? onResend : onRecord}>
                <span>{problem.button}</span>
              </MainButton>
            </Actions>
          </>
        }
      />
    </>
  );
}
