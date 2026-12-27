"use client";

import { useState } from "react";
import { Lightbox } from "@/components/ui/lightbox";
import { fmtStampDay } from "@/lib/dates";

/** Photos a contractor chose for the page. The first one leads. */
export function PickedPhotos({ photos, token }: { photos: { id: string; caption: string | null; at: string }[]; token: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const items = photos.map((p) => ({ id: p.id, src: `/api/photos/${p.id}?t=${token}`, title: p.caption || "Photo", meta: fmtStampDay(new Date(p.at)) }));
  return (
    <>
      <div className="pblock__photos" data-n={Math.min(items.length, 5)}>
        {items.map((it, i) => (
          <button key={it.id} type="button" onClick={() => setOpen(i)} aria-label={`Open ${it.title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.src} alt={it.title} loading="lazy" draggable={false} />
          </button>
        ))}
      </div>
      <Lightbox items={items} index={open} onIndex={setOpen} />
    </>
  );
}
