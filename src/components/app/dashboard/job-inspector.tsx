"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { StoredIcon } from "@/components/ui/stored-icon";
import { useToast } from "@/components/ui/toast";
import { copyText } from "@/lib/clipboard";
import { IconArrowRight, IconEdit, IconFileDollar, IconHomeFilled, IconHourglassFilled, IconLink, IconX } from "@/lib/icons";
import { Spring } from "@/lib/motion/spring";
import { dollars } from "@/lib/money";
import { useJobEditor } from "../job-editor";
import { JobBadge } from "../status-badge";
import type { JobCard } from "./types";

const noop = () => () => {};

const PHASE_LABEL: Record<string, string> = { done: "Done", active: "Now", next: "Next", todo: "Planned" };

/** Rubber-band past the open edge (apple-design §9). */
const rubberband = (over: number, dim: number, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));

/**
 * Quick look at one job, riding a spring from the right. Non-modal, so the dashboard stays usable.
 * Drag the header to throw it away; release velocity decides, not position alone.
 */
export function JobInspector({ job, onClose }: { job: JobCard | null; onClose: () => void }) {
  const host = useSyncExternalStore(noop, () => document.querySelector<HTMLElement>(".main"), () => null);
  const [shown, setShown] = useState(job);
  if (job && job !== shown) setShown(job);
  const sheet = useRef<HTMLDivElement>(null);
  const spring = useRef<Spring | null>(null);
  const toast = useToast();
  const edit = useJobEditor();

  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    const width = () => el.offsetWidth + 16;
    const s = new Spring(width(), {
      stiffness: 560,
      damping: 36,
      mass: 0.8,
      onUpdate: (v) => {
        el.style.transform = `translateX(${v}px)`;
        el.style.visibility = v >= width() - 1 ? "hidden" : "visible";
      },
    });
    s.set(width());
    spring.current = s;
    return () => s.stop();
  }, [host]);

  const open = !!job;
  useEffect(() => {
    const el = sheet.current;
    if (!el || !spring.current) return;
    host?.toggleAttribute("data-inspector-open", open);
    spring.current.to(open ? 0 : el.offsetWidth + 16);
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented && !document.querySelector(".ctx-menu[data-open], .dialog[data-open], .dialog-root, .side-panel-root")) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, host, onClose]);

  useEffect(() => () => host?.removeAttribute("data-inspector-open"), [host]);

  const drag = useRef<{ id: number; start: number; from: number; hist: { x: number; t: number }[] } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("button, a") || !spring.current) return;
    spring.current.stop();
    drag.current = { id: e.pointerId, start: e.clientX, from: spring.current.value, hist: [] };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || !spring.current || !sheet.current) return;
    const raw = d.from + (e.clientX - d.start);
    const v = raw < 0 ? rubberband(raw, sheet.current.offsetWidth) : raw;
    d.hist = [...d.hist.filter((h) => e.timeStamp - h.t < 100), { x: v, t: e.timeStamp }];
    spring.current.set(v);
  };
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id || !spring.current || !sheet.current) return;
    drag.current = null;
    const [a, b] = [d.hist[0], d.hist.at(-1)];
    const velocity = a && b && b.t > a.t ? ((b.x - a.x) / (b.t - a.t)) * 1000 : 0;
    const landing = spring.current.value + (velocity / 1000) * (0.998 / (1 - 0.998));
    const w = sheet.current.offsetWidth + 16;
    if (landing > w / 2) onClose();
    else spring.current.to(0, velocity);
  };

  if (!host) return null;
  const j = shown;
  const waiting = j?.waiting ?? [];
  return createPortal(
    <aside ref={sheet} className="inspector job-insp" aria-label={j ? `${j.name} at a glance` : "Job"} inert={!open} style={{ visibility: "hidden" }}>
      {j && (
        <>
          <div className="inspector__grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
            <span className="project__icon project__icon--mono" data-color={j.color ?? undefined}><StoredIcon name={j.icon} fallback={IconHomeFilled} /></span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="t-ui truncate">{j.name}</div>
              <div className="t-caption muted truncate">{j.client}</div>
            </div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <IconX className="ti" size={16} aria-hidden />
            </button>
          </div>
          <div className="inspector__body">
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <JobBadge waiting={waiting.length} status={j.status} late={j.late} />
              {j.dates && <span className="t-caption muted">{j.dates}</span>}
            </div>
            <div className="stat-grid">
              <div className="stat"><b>{j.agreed ? dollars(j.agreed) : j.quote ? dollars(j.quote.total) : "—"}</b><span>{j.agreed ? "Agreed" : "Quoted"}</span></div>
              <div className="stat"><b>{j.progress}%</b><span>Done</span></div>
              <div className="stat"><b>{waiting.length}</b><span>Waiting</span></div>
            </div>

            {j.address && (
              <div>
                <div className="insp-label">Address</div>
                <div className="t-label">{j.address}</div>
              </div>
            )}

            <div>
              <div className="insp-label">Schedule</div>
              {j.phases.length === 0 ? (
                <div className="t-label muted">No phases yet.</div>
              ) : (
                <ol className="insp-phases">
                  {j.phases.map((p) => (
                    <li key={p.id} data-status={p.status}>
                      <span className="insp-phases__dot" aria-hidden />
                      <span className="truncate">{p.name}</span>
                      <span className="t-caption muted">{PHASE_LABEL[p.status] ?? p.status}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            <div>
              <div className="insp-label">Waiting on {j.clientFirst}</div>
              {waiting.length === 0 ? (
                <div className="t-label muted">Nothing. You&apos;re clear to keep working.</div>
              ) : (
                <ul className="insp-wait">
                  {waiting.map((w) => (
                    <li key={w.id}>
                      <IconHourglassFilled className="ti" size={14} aria-hidden />
                      <div style={{ minWidth: 0 }}>
                        <div className="t-label truncate">{w.title}</div>
                        <div className="t-caption muted truncate">{w.detail} · {w.since}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
          <div className="job-insp__foot">
            <Link href={`/app/projects/${j.id}`} className="btn btn--primary" style={{ flex: 1, justifyContent: "center" }}>
              Open job
              <IconArrowRight className="ti" size={14} aria-hidden />
            </Link>
            <button type="button" className="icon-btn" aria-label="Edit details" title="Edit details" onClick={() => edit(j.id)}>
              <IconEdit className="ti" size={16} aria-hidden />
            </button>
            <Link href={`/app/projects/${j.id}/quote`} className="icon-btn" aria-label="Open quote" title="Open quote">
              <IconFileDollar className="ti" size={16} aria-hidden />
            </Link>
            <button
              type="button"
              className="icon-btn"
              aria-label="Copy client link"
              title="Copy client link"
              onClick={async () => toast((await copyText(`${location.origin}/p/${j.token}`)) ? `Link copied. Send it to ${j.clientFirst}` : "Couldn't copy. Open the job to copy it from there.")}
            >
              <IconLink className="ti" size={16} aria-hidden />
            </button>
          </div>
        </>
      )}
    </aside>,
    host,
  );
}
