"use client";

import { IconAlertCircleFilled } from "@tabler/icons-react";
import { type ReactNode, useActionState, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/components/ui/toast";
import type { ActionResult } from "@/server/result";

type FormAction = (prev: ActionResult<never> | ActionResult | null, form: FormData) => Promise<ActionResult<unknown>>;

type FormDialogProps = {
  trigger: ReactNode;
  triggerClassName?: string;
  title: string;
  description?: string;
  submitLabel: string;
  action: FormAction;
  hidden?: Record<string, string>;
  children: ReactNode;
  width?: number;
  onDone?: (result: ActionResult<unknown>) => void;
};

/** A form in the kit's dialog. Closes and toasts on success; keeps the input and shows the error otherwise. */
export function FormDialog({ trigger, triggerClassName = "tpill", title, description, submitLabel, action, hidden, children, width = 420, onDone }: FormDialogProps) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action as (p: ActionResult<unknown> | null, f: FormData) => Promise<ActionResult<unknown>>, null);
  const toast = useToast();
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const handled = useRef<typeof state>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!state || handled.current === state) return;
    handled.current = state;
    if (state.ok) {
      setOpen(false);
      if (state.message) toast(state.message);
      onDone?.(state);
    }
  }, [state, toast, onDone]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => dialog.current?.querySelector<HTMLElement>("input:not([type=hidden]),textarea,select")?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => setOpen(true)}>
        {trigger}
      </button>
      {mounted &&
        createPortal(
          <>
            <div className="scrim" data-open={open ? "" : undefined} onClick={() => setOpen(false)} />
            <div ref={dialog} className="dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} data-open={open ? "" : undefined} style={{ maxWidth: width }} inert={!open}>
              <h3 id={titleId}>{title}</h3>
              {description && <p>{description}</p>}
              <form action={formAction} className="stack form-stack">
                {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                {children}
                {state && !state.ok && (
                  <div className="notice notice--danger" role="alert">
                    <IconAlertCircleFilled className="ti" size={16} aria-hidden />
                    <span>{state.error}</span>
                  </div>
                )}
                <div className="dialog__footer">
                  <button type="button" className="btn btn--outline" onClick={() => setOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--primary" disabled={pending}>
                    {pending ? "Saving…" : submitLabel}
                  </button>
                </div>
              </form>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}

type FieldProps = { label: string; hint?: string; children: ReactNode; className?: string };

export function Field({ label, hint, children, className = "" }: FieldProps) {
  return (
    <label className={`field ${className}`}>
      <span className="field__label">{label}</span>
      {children}
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}
