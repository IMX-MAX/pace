import type { ReactNode } from "react";
import { type FileKind, extOf, fileKindLabel, fmtBytes } from "@/content/worksite";
import { fmtStampDay } from "@/lib/dates";

export type FileItem = { id: string; name: string; kind: FileKind; sizeBytes: number; createdAt: Date; shared?: boolean };

export function FileList({ files, token, tools }: { files: FileItem[]; token?: string; tools?: (f: FileItem) => ReactNode }) {
  return (
    <ul className="files">
      {files.map((f) => (
        <li key={f.id}>
          <span className="files__ext" aria-hidden>{extOf(f.name).slice(0, 4)}</span>
          <a href={`/api/files/${f.id}${token ? `?t=${token}` : ""}`} target="_blank" rel="noreferrer">
            <b className="truncate">{f.name}</b>
            <span className="t-caption muted truncate">{[fileKindLabel(f.kind), fmtBytes(f.sizeBytes), fmtStampDay(f.createdAt)].join(" · ")}</span>
          </a>
          {f.shared && <span className="badge badge--outline">Client can see</span>}
          {tools && <span className="files__tools">{tools(f)}</span>}
        </li>
      ))}
    </ul>
  );
}
