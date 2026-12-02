"use client";

import { IconAlertCircleFilled } from "@tabler/icons-react";
import { type ReactNode, useActionState } from "react";
import type { ActionResult } from "@/server/result";

type AuthFormProps = {
  action: (prev: ActionResult | null, form: FormData) => Promise<ActionResult>;
  submitLabel: string;
  pendingLabel: string;
  children: ReactNode;
};

export function AuthForm({ action, submitLabel, pendingLabel, children }: AuthFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className="stack" style={{ gap: 12 }}>
      {children}
      {state && !state.ok && (
        <div className="notice" role="alert">
          <IconAlertCircleFilled className="ti" size={16} aria-hidden />
          <span>{state.error}</span>
        </div>
      )}
      <button type="submit" className="squish squish--block" disabled={pending}>
        {pending ? pendingLabel : submitLabel}
      </button>
    </form>
  );
}
