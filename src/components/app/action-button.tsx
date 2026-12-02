"use client";

import { IconAlertCircleFilled } from "@tabler/icons-react";
import { type ReactNode, useTransition } from "react";
import { type ConfirmOptions, useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/server/result";

type ActionButtonProps = {
  run: () => Promise<ActionResult<unknown>>;
  children: ReactNode;
  className?: string;
  pendingLabel?: string;
  success?: string;
  confirm?: string | ConfirmOptions;
  label?: string;
  disabled?: boolean;
};

const errIcon = <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />;

/** A button bound to one server action, with pending state and a toast for the outcome. */
export function ActionButton({ run, children, className = "btn btn--outline btn--sm", pendingLabel, success, confirm, label, disabled }: ActionButtonProps) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const ask = useConfirm();

  async function onClick() {
    if (confirm && !(await ask(typeof confirm === "string" ? { title: confirm } : confirm))) return;
    start(async () => {
      try {
        const result = await run();
        if (!result.ok) toast(result.error, errIcon);
        else if (success ?? result.message) toast((success ?? result.message)!);
      } catch {
        toast("We couldn't reach Pace. Check your connection and try again.", errIcon);
      }
    });
  }

  return (
    <button type="button" className={className} onClick={onClick} disabled={pending || disabled} aria-busy={pending} aria-label={label}>
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
