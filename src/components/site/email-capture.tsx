"use client";

import { submitWith } from "@/lib/submit";
import { useActionState, useEffect } from "react";
import { type FormState, joinWithEmail } from "@/app/actions/leads";
import { useToast } from "@/components/ui/toast";

export function EmailCapture({ source, className = "lfoot__form" }: { source: string; className?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(joinWithEmail, null);
  const toast = useToast();

  useEffect(() => {
    if (state) toast(state.message);
  }, [state, toast]);

  return (
    <form className={className} action={action} onSubmit={submitWith(action)} data-error-host="">
      <input type="hidden" name="source" value={source} />
      <input type="email" name="email" placeholder="you@yourcrew.ca" aria-label="Email" required disabled={pending} />
      <button disabled={pending}>{pending ? "Sending…" : "Email me updates"}</button>
    </form>
  );
}
