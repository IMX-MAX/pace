"use client";

import { createContext, createElement, type ReactNode, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IconAlertTriangleFilled, IconQuestionMark, IconSendFilled } from "@/lib/icons";

export type ConfirmOptions = { title: string; body?: string; confirmLabel?: string; tone?: "default" | "good" | "danger" };
const MARK = { default: IconQuestionMark, good: IconSendFilled, danger: IconAlertTriangleFilled };
type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => true);

export const useConfirm = () => useContext(ConfirmContext);

/** App-wide confirm dialog in the kit's style; replaces window.confirm. */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [open, setOpen] = useState(false);
  const okBtn = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  const confirm = useCallback((o: ConfirmOptions) => new Promise<boolean>((resolve) => {
    setPending({ ...o, resolve });
    setOpen(true);
  }), []);

  const close = useCallback((ok: boolean) => {
    setOpen(false);
    setPending((p) => {
      p?.resolve(ok);
      return p;
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close(false);
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => okBtn.current?.focus(), 40);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open, close]);

  const tone = pending?.tone ?? "default";
  const okClass = tone === "danger" ? "btn btn--danger" : tone === "good" ? "btn btn--good" : "btn btn--primary";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {pending &&
        createPortal(
          <>
            <div className="scrim" data-open={open ? "" : undefined} onClick={() => close(false)} />
            <div className="dialog dialog--confirm" role="alertdialog" aria-modal="true" aria-labelledby={titleId} data-open={open ? "" : undefined} inert={!open}>
              <div className="dialog__ask">
                <span className="dialog__mark" data-tone={tone} aria-hidden>{createElement(MARK[tone], { className: "ti", size: 18 })}</span>
                <div>
                  <h3 id={titleId}>{pending.title}</h3>
                  {pending.body && <p>{pending.body}</p>}
                </div>
              </div>
              <div className="dialog__footer">
                <button type="button" className="btn btn--outline" onClick={() => close(false)}>Cancel</button>
                <button ref={okBtn} type="button" className={okClass} onClick={() => close(true)}>{pending.confirmLabel ?? "Confirm"}</button>
              </div>
            </div>
          </>,
          document.body,
        )}
    </ConfirmContext.Provider>
  );
}
