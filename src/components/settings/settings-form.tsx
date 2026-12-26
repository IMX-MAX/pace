"use client";

import { InfoTip } from "@/components/ui/info-tip";
import { IconAlertCircleFilled, IconCheck } from "@/lib/icons";
import { type ReactNode, startTransition, useActionState, useEffect, useRef } from "react";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/server/result";

/** Fired on the form after a successful save, so fields holding one-shot input (a file, a remove flag) can clear it. */
export const SAVED_EVENT = "pace:saved";

type SettingsFormProps = {
  action: (prev: unknown, form: FormData) => Promise<ActionResult>;
  title: string;
  description: string;
  children: ReactNode;
  submitLabel?: string;
};

/** One settings card: a form with its own save button and inline error. */
export function SettingsForm({ action, title, description, children, submitLabel = "Save" }: SettingsFormProps) {
  const [state, formAction, pending] = useActionState(action, null);
  const toast = useToast();
  const card = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!state?.ok) return;
    toast(state.message ?? "Saved", <IconCheck className="ti" size={16} aria-hidden />);
    const el = card.current;
    if (!el) return;
    el.dispatchEvent(new Event(SAVED_EVENT));
    el.classList.remove("edit-flash");
    const raf = requestAnimationFrame(() => el.classList.add("edit-flash"));
    return () => cancelAnimationFrame(raf);
  }, [state, toast]);

  return (
    <form
      ref={card}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
      className="card settings-card rise">
      <div className="settings-card__head">
        <div className="with-tip">
          <h3>{title}</h3>
          <InfoTip>{description}</InfoTip>
        </div>
      </div>
      <div className="settings-card__body">{children}</div>
      <div className="settings-card__foot">
        {state && !state.ok && (
          <span className="notice notice--bad" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden />{state.error}</span>
        )}
        <span className="spacer" />
        <button type="submit" className="btn btn--primary" disabled={pending} aria-busy={pending}>{pending ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );
}
