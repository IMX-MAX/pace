import { IconExternalLink } from "@/lib/icons";
import type { CustomBlock as Block } from "@/lib/client-page";
import { FileList } from "@/components/app/job/file-list";
import type { JobFile } from "@/server/queries/project";
import type { Marks } from "@/lib/marks";
import { PickedPhotos } from "./picked-photos";

type Photo = { id: string; caption: string | null; marks: Marks | null; createdAt: Date };

/** Whether there's anything to draw: a file can be deleted or a photo taken down after the page was arranged. */
export const blockReady = (b: Block, photos: Photo[], files: JobFile[]) =>
  b.type === "note" ? Boolean(b.title || b.text) : b.type === "photos" ? b.photoIds.some((id) => photos.some((x) => x.id === id)) : b.type === "file" ? files.some((f) => f.id === b.fileId) : Boolean(b.url);

/** Something the contractor added to one client's page: words, chosen photos, a file or a link. */
export function CustomBlock({ block: b, token, photos, files }: { block: Block; token: string; photos: Photo[]; files: JobFile[] }) {
  if (b.type === "note")
    return (
      <section className="card pblock pblock--note">
        {b.title && <h3>{b.title}</h3>}
        {b.text && <p>{b.text}</p>}
      </section>
    );

  if (b.type === "photos") {
    const picked = b.photoIds.flatMap((id) => photos.find((x) => x.id === id) ?? []);
    return (
      <section className="card pblock">
        {b.title && <div className="panel__head"><h3>{b.title}</h3></div>}
        <PickedPhotos token={token} photos={picked.map((x) => ({ id: x.id, caption: x.caption, marks: x.marks, at: x.createdAt.toISOString() }))} />
      </section>
    );
  }

  if (b.type === "file") {
    const file = files.find((f) => f.id === b.fileId);
    if (!file) return null;
    const src = `/api/files/${file.id}?t=${token}`;
    const pdf = file.name.toLowerCase().endsWith(".pdf");
    const image = /\.(png|jpe?g|webp)$/i.test(file.name);
    return (
      <section className="card pblock">
        <div className="panel__head">
          <h3 className="truncate">{b.title || file.name}</h3>
          <span className="spacer" />
          {(pdf || image) && <a className="btn btn--outline btn--sm" href={src} target="_blank" rel="noreferrer"><IconExternalLink className="ti" size={14} aria-hidden />Open</a>}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && <img className="pblock__img" src={src} alt={b.title || file.name} loading="lazy" />}
        {/* Phones only show the first page of a PDF in a frame, so there the row below opens the whole thing. */}
        {pdf && <iframe className="pblock__pdf" src={`${src}#toolbar=0&navpanes=0&view=FitH`} title={b.title || file.name} loading="lazy" />}
        {!image && <div className="panel__body" data-phone={pdf ? "" : undefined}><FileList files={[{ ...file, shared: undefined }]} token={token} /></div>}
      </section>
    );
  }

  return (
    <a className="card pblock pblock--link" href={b.url} target="_blank" rel="noreferrer noopener">
      <span><b>{b.title || new URL(b.url).hostname.replace(/^www\./, "")}</b><span className="t-caption muted">{new URL(b.url).hostname.replace(/^www\./, "")}</span></span>
      <IconExternalLink className="ti" size={18} aria-hidden />
    </a>
  );
}
