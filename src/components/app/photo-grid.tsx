"use client";

import { useMemo, useState } from "react";
import { deletePhoto } from "@/app/actions/photos";
import { ContextTarget, type MenuEntry } from "@/components/ui/context-menu";
import { Lightbox, type LightboxItem } from "@/components/ui/lightbox";
import { useRunAction } from "@/components/ui/use-run-action";
import { fmtStampDay } from "@/lib/dates";
import { IconDownload, IconMaximize, IconPhoto, IconTrash } from "@/lib/icons";

type Photo = { id: string; caption: string | null; createdAt: Date; phaseId?: string | null };

type PhotoGridProps = {
  photos: Photo[];
  /** Client-link token; photos load through /api/photos, which checks the session or this token. */
  token?: string;
  /** Phase names by id, shown on tiles and in the viewer. */
  phases?: Map<string, string>;
  /** Contractor view: right-click menu and delete. */
  editable?: boolean;
  /** Show this many until "Show all". */
  limit?: number;
  empty?: string;
};

function download(src: string) {
  const a = document.createElement("a");
  a.href = src;
  a.download = "";
  document.body.append(a);
  a.click();
  a.remove();
}

const CONFIRM = { title: "Delete this photo?", body: "It comes off the client link too. This can't be undone.", confirmLabel: "Delete", tone: "danger" as const };

/** Progress photos grouped by the day they were posted, opening in an in-app viewer. */
export function PhotoGrid({ photos, token, phases, editable, limit, empty = "No photos yet." }: PhotoGridProps) {
  const [open, setOpen] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const run = useRunAction();
  const src = (id: string) => `/api/photos/${id}${token ? `?t=${token}` : ""}`;

  const shown = limit && !all ? photos.slice(0, limit) : photos;
  const items: LightboxItem[] = useMemo(
    () =>
      shown.map((p) => {
        const phase = p.phaseId ? phases?.get(p.phaseId) : undefined;
        return { id: p.id, src: src(p.id), title: p.caption || "Progress photo", meta: [fmtStampDay(p.createdAt), phase].filter(Boolean).join(" · ") };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- src only depends on token
    [shown, phases, token],
  );
  const days = useMemo(() => {
    const out: { day: string; from: number; count: number }[] = [];
    shown.forEach((p, i) => {
      const day = fmtStampDay(p.createdAt);
      if (out.at(-1)?.day === day) out.at(-1)!.count++;
      else out.push({ day, from: i, count: 1 });
    });
    return out;
  }, [shown]);

  if (!photos.length)
    return (
      <div className="pgrid-empty">
        <span className="pgrid-empty__icon"><IconPhoto className="ti" size={20} aria-hidden /></span>
        <span>{empty}</span>
      </div>
    );

  const remove = (id: string) => run(() => deletePhoto(id), { confirm: CONFIRM, success: "Photo deleted", after: () => setOpen(null) });
  const menu = (i: number): MenuEntry[] => [
    { label: "Open", icon: IconMaximize, onSelect: () => setOpen(i) },
    { label: "Download", icon: IconDownload, onSelect: () => download(items[i].src) },
    "sep",
    { label: "Delete photo", icon: IconTrash, danger: true, onSelect: () => remove(items[i].id) },
  ];

  return (
    <div className="pgrid">
      {days.map((g) => (
        <section key={g.day} className="pgrid__day">
          <h4 className="pgrid__label">
            {g.day}
            <span>{g.count} photo{g.count > 1 ? "s" : ""}</span>
          </h4>
          <div className="pgrid__tiles">
            {items.slice(g.from, g.from + g.count).map((it, k) => {
              const i = g.from + k;
              const phase = shown[i].phaseId ? phases?.get(shown[i].phaseId!) : undefined;
              const tile = (
                <button type="button" className="ptile" onClick={() => setOpen(i)} aria-label={`Open ${it.title}`} style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
                  <img src={it.src} alt="" loading="lazy" draggable={false} />
                  <span className="ptile__shade" />
                  {phase && <span className="ptile__phase">{phase}</span>}
                  <span className="ptile__cap truncate">{it.title}</span>
                </button>
              );
              return editable ? (
                <ContextTarget key={it.id} items={() => menu(i)} className="ptile-wrap">
                  {tile}
                </ContextTarget>
              ) : (
                <div key={it.id} className="ptile-wrap">{tile}</div>
              );
            })}
          </div>
        </section>
      ))}
      {limit && photos.length > limit && (
        <button type="button" className="btn btn--outline btn--sm pgrid__more" onClick={() => setAll((v) => !v)}>
          {all ? "Show fewer" : `Show all ${photos.length} photos`}
        </button>
      )}
      <Lightbox
        items={items}
        index={open}
        onIndex={setOpen}
        actions={
          editable
            ? (it) => (
                <button type="button" className="lightbox__btn" onClick={() => remove(it.id)} aria-label="Delete photo">
                  <IconTrash className="ti" size={18} aria-hidden />
                </button>
              )
            : undefined
        }
      />
    </div>
  );
}
