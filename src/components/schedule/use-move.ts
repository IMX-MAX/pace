"use client";

import { useCallback } from "react";
import { emailNewDates, type Moved } from "@/app/actions/schedule";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { fmtDay } from "@/lib/dates";
import type { ActionResult } from "@/server/result";

/** The finish date each client last heard, kept while dates are being dragged around so the email compares the right two. */
const known = new Map<string, string>();

/** Runs a change to the schedule. If the job's finish date moved, offers to email the client. */
export function useMove() {
  const run = useRunAction();
  const toast = useToast();
  return useCallback(
    (action: () => Promise<ActionResult<Moved>>) =>
      run(async () => {
        const result = await action();
        const moved = result.ok ? result.data : null;
        if (!moved) return result;
        const from = known.get(moved.projectId) ?? moved.from;
        known.set(moved.projectId, from);
        if (from === moved.to) return result;
        toast(`Finish date is now ${fmtDay(moved.to)}`, undefined, {
          label: `Email ${moved.client}`,
          run: () => run(() => emailNewDates(moved.projectId, from), { after: () => known.delete(moved.projectId) }),
        });
        return { ...result, message: undefined };
      }),
    [run, toast],
  );
}
