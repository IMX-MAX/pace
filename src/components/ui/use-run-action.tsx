"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { type ConfirmOptions, useConfirm } from "@/components/ui/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { IconAlertCircleFilled } from "@/lib/icons";
import type { ActionResult } from "@/server/result";

const errIcon = <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />;

/** Runs a server action from a menu or shortcut: optional confirm, toast on outcome, refresh after. */
export function useRunAction() {
  const toast = useToast();
  const ask = useConfirm();
  const router = useRouter();
  return useCallback(
    async (run: () => Promise<ActionResult<unknown>>, opts: { confirm?: ConfirmOptions; success?: string; after?: () => void } = {}) => {
      if (opts.confirm && !(await ask(opts.confirm))) return false;
      try {
        const result = await run();
        if (!result.ok) {
          toast(result.error, errIcon);
          return false;
        }
        if (opts.success ?? result.message) toast((opts.success ?? result.message)!);
        opts.after?.();
        router.refresh();
        return true;
      } catch {
        toast("We couldn't reach Pace. Check your connection and try again.", errIcon);
        return false;
      }
    },
    [ask, toast, router],
  );
}
