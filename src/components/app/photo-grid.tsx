import { IconPhoto } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { fmtStampDay } from "@/lib/dates";

type Photo = { id: string; caption: string | null; createdAt: Date };

/** Photos load through /api/photos, which checks the session or the client-link token. */
export function PhotoGrid({ photos, token, columns, actions, empty = "No photos yet." }: { photos: Photo[]; token?: string; columns?: number; actions?: (p: Photo) => ReactNode; empty?: string }) {
  if (!photos.length)
    return (
      <div className="photos" style={columns ? { gridTemplateColumns: `repeat(${columns}, 1fr)` } : undefined}>
        <div className="photo photo--empty">
          <div className="photo__img"><IconPhoto className="ti" size={20} aria-hidden /></div>
          <div className="photo__cap">{empty}</div>
        </div>
      </div>
    );
  return (
    <div className="photos" style={columns ? { gridTemplateColumns: `repeat(${columns}, 1fr)` } : undefined}>
      {photos.map((p) => (
        <figure key={p.id} className="photo">
          <a className="photo__img" href={`/api/photos/${p.id}${token ? `?t=${token}` : ""}`} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own route, sized in the browser before upload */}
            <img src={`/api/photos/${p.id}${token ? `?t=${token}` : ""}`} alt={p.caption ?? "Progress photo"} loading="lazy" />
          </a>
          <figcaption className="photo__cap">
            <span className="truncate">{p.caption || "Progress photo"}</span>
            <span>{fmtStampDay(p.createdAt)}</span>
            {actions?.(p)}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
