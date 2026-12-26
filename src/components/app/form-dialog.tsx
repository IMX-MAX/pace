"use client";

import { InfoTip } from "@/components/ui/info-tip";
import { IconAlertCircleFilled, IconX } from "@/lib/icons";
import { Fragment, type ReactNode, useActionState, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/components/ui/toast";
import { submitWith } from "@/lib/submit";
import type { ActionResult } from "@/server/result";

const noop = () => () => {};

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
  const [round, setRound] = useState(0);
  const toast = useToast();
  const [state, formAction, pending] = useActionState(async (prev: ActionResult<unknown> | null, form: FormData) => {
    const result = await (action as (p: ActionResult<unknown> | null, f: FormData) => Promise<ActionResult<unknown>>)(prev, form);
    if (result.ok) {
      setOpen(false);
      setRound((r) => r + 1);
      if (result.message) toast(result.message);
      onDone?.(result);
    }
    return result;
  }, null);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => !dialog.current?.contains(document.activeElement) && dialog.current?.querySelector<HTMLElement>("input:not([type=hidden]):not(.proxy-input),textarea,select")?.focus(), 60);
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
              <header className="dialog__head">
                <div className="with-tip">
                  <h3 id={titleId}>{title}</h3>
                  {description && <InfoTip>{description}</InfoTip>}
                </div>
                <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}>
                  <IconX className="ti" size={16} aria-hidden />
                </button>
              </header>
              <form action={formAction} onSubmit={submitWith(formAction)} className="dialog__form">
                <div className="dialog__body stack form-stack">
                {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <Fragment key={round}>{children}</Fragment>
                {state && !state.ok && (
                  <div className="notice notice--danger" role="alert">
                    <IconAlertCircleFilled className="ti" size={16} aria-hidden />
                    <span>{state.error}</span>
                  </div>
                )}
                </div>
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
