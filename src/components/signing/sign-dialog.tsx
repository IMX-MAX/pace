"use client";

import { type PointerEvent, type ReactNode, useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { useToast } from "@/components/ui/toast";
import { IconAlertCircleFilled, IconSignature, IconX } from "@/lib/icons";
import { isSignaturePath, MAX_PATH, PAD, type Point, type SignatureInput, smooth, strokesToPath } from "@/lib/signature";
import type { ActionResult } from "@/server/result";
import { SignatureInk } from "./signature-mark";

const noop = () => () => {};

type Props = {
  trigger: string;
  title: string;
  /** What they're agreeing to, above the box. */
  children: ReactNode;
  name: string;
  submitLabel: string;
  /** The one sentence their signature stands for. */
  agree: string;
  run: (signature: SignatureInput) => Promise<ActionResult<unknown>>;
};

/** Reads what's being agreed to, a name and a signature. Drawn with a finger or mouse, or typed. */
export function SignDialog({ trigger, title, children, name: given, submitLabel, agree, run }: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(given);
  const [typed, setTyped] = useState(false);
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    if (!open) return;
    const back = opener.current;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    const t = window.setTimeout(() => box.current?.focus({ preventScroll: true }), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
      back?.focus({ preventScroll: true });
    };
  }, [open]);

  function sign() {
    const path = strokesToPath(strokes);
    if (name.trim().length < 2) return setError("Add your full name.");
    if (!typed && !isSignaturePath(path)) return setError("Sign in the box first, or type your name instead.");
    setError(null);
    start(async () => {
      try {
        const r = await run({ name, path: typed ? null : path });
        if (!r.ok) return setError(r.error);
        setOpen(false);
        toast(r.message ?? "Signed");
      } catch {
        setError("We couldn't save your signature. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <button ref={opener} type="button" className="btn btn--good" onClick={() => setOpen(true)}>
        <IconSignature className="ti" size={16} aria-hidden />{trigger}
      </button>
      {mounted &&
        createPortal(
          <>
            <div className="scrim" data-open={open ? "" : undefined} onClick={() => !pending && setOpen(false)} />
            <div ref={box} tabIndex={-1} className="dialog sign" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} data-open={open ? "" : undefined} inert={!open}>
              <header className="dialog__head">
                <h3 id={`${id}-t`}>{title}</h3>
                <button type="button" className="icon-btn" aria-label="Close" onClick={() => setOpen(false)}><IconX className="ti" size={16} aria-hidden /></button>
              </header>
              <form className="dialog__form" onSubmit={(e) => (e.preventDefault(), sign())}>
                <div className="dialog__body stack form-stack">
                  {children}
                  <label className="field">
                    <span className="field__label">Your full name</span>
                    <input className="input" value={name} maxLength={100} autoComplete="name" onChange={(e) => setName(e.target.value)} />
                  </label>
                  <div className="field">
                    <div className="sign__bar">
                      <span className="field__label">Your signature</span>
                      <span className="spacer" />
                      {!typed && strokes.length > 0 && <button type="button" onClick={() => setStrokes([])}>Clear</button>}
                      <button type="button" onClick={() => (setTyped(!typed), setError(null))}>{typed ? "Draw it instead" : "Type it instead"}</button>
                    </div>
                    {typed ? (
                      <div className="pad pad--typed"><SignatureInk path={null} name={name.trim() || "Your name"} /></div>
                    ) : (
                      <Pad strokes={strokes} onChange={(s) => (setStrokes(s), setError(null))} />
                    )}
                  </div>
                  {error && <div className="notice notice--danger" role="alert"><IconAlertCircleFilled className="ti" size={16} aria-hidden /><span>{error}</span></div>}
                  <p className="sign__agree">{agree}</p>
                </div>
                <div className="dialog__footer">
                  <button type="button" className="btn btn--outline" onClick={() => setOpen(false)} disabled={pending}>Not yet</button>
                  <button type="submit" className="btn btn--good" disabled={pending} aria-busy={pending}>{pending ? "Signing…" : submitLabel}</button>
                </div>
              </form>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}

function Pad({ strokes, onChange }: { strokes: Point[][]; onChange: (s: Point[][]) => void }) {
  const svg = useRef<SVGSVGElement>(null);
  const live = useRef<Point[][] | null>(null);

  const at = (e: { clientX: number; clientY: number }): Point => {
    const r = svg.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * PAD.width, ((e.clientY - r.top) / r.height) * PAD.height];
  };
  function down(e: PointerEvent) {
    if (e.button !== 0 || live.current) return;
    e.preventDefault();
    svg.current!.setPointerCapture(e.pointerId);
    live.current = [...strokes, [at(e)]];
    onChange(live.current);
  }
  function move(e: PointerEvent) {
    if (!live.current) return;
    const line = [...live.current.at(-1)!];
    // Browsers bundle fast movements; the bundled points are what keep a quick signature smooth.
    const bundled = e.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const p of (bundled.length ? bundled : [e]).map(at)) {
      const last = line.at(-1)!;
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 3) line.push(p);
    }
    const next = [...live.current.slice(0, -1), line];
    if (strokesToPath(next).length > MAX_PATH) return;
    live.current = next;
    onChange(next);
  }
  const up = () => (live.current = null);

  const path = strokesToPath(strokes);
  return (
    <div className="pad">
      <svg ref={svg} className="ink" viewBox={`0 0 ${PAD.width} ${PAD.height}`} role="img" aria-label="Signature box" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
        {path && <path d={smooth(path)} />}
      </svg>
      <span className="pad__line" aria-hidden />
      {!path && <span className="pad__hint" aria-hidden>Sign here with your finger or mouse</span>}
    </div>
  );
}
