import type { ErrorCode } from "../../shared/types.ts";
import { Actions, MainButton, Screen } from "../components/ui.tsx";
import { PROBLEMS } from "../errors.ts";

type Props = { code: ErrorCode; onResend: () => void; onRecord: () => void };

export function ProblemScreen({ code, onResend, onRecord }: Props) {
  const problem = PROBLEMS[code];
  return (
    <Screen title={problem.title}>
      <p className="text-lg text-muted">{problem.body}</p>
      <Actions>
        <MainButton onClick={problem.next === "resend" ? onResend : onRecord}>
          {problem.button}
        </MainButton>
      </Actions>
    </Screen>
  );
}
