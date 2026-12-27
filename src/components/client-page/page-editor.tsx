"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { discardClientPageDraft, publishClientPage, saveClientPageDraft } from "@/app/actions/client-page";
import { Topbar } from "@/components/app/topbar";
import { DRAFT_SAVED } from "@/components/portal/draft-refresh";
import { InfoTip } from "@/components/ui/info-tip";
import { useRunAction } from "@/components/ui/use-run-action";
import { type Block, type ClientPage, type CustomBlock, MAX_BLOCKS, readPage, type SectionKey, standardPage } from "@/lib/client-page";
import { IconArrowLeft, IconEye, IconFileText, IconLink, IconNote, IconPhoto } from "@/lib/icons";
import { BlockList } from "./block-list";
import { PagePreview } from "./page-preview";

export type EditorPhoto = { id: string; caption: string | null };
export type EditorFile = { id: string; name: string; shared: boolean };
type Props = { projectId: string; projectName: string; token: string; first: string; published: ClientPage; draft: ClientPage | null; off: SectionKey[]; photos: EditorPhoto[]; files: EditorFile[] };

const ADD = [
  { type: "note", label: "Note", icon: IconNote },
  { type: "photos", label: "Photos", icon: IconPhoto },
  { type: "file", label: "PDF or file", icon: IconFileText },
  { type: "link", label: "Link", icon: IconLink },
] as const;

const fresh = (type: CustomBlock["type"]): CustomBlock => {
  const base = { id: crypto.randomUUID(), title: "" };
  return type === "note" ? { ...base, type, text: "" } : type === "photos" ? { ...base, type, photoIds: [] } : type === "file" ? { ...base, type, fileId: "" } : { ...base, type, url: "" };
};

/** Arranges one client's page. Everything is kept as a draft until it's published. */
export function PageEditor({ projectId, projectName, token, first, published, draft, off, photos, files: known }: Props) {
  const [page, setPage] = useState<ClientPage>(draft ?? published);
  const [dirty, setDirty] = useState(Boolean(draft));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [open, setOpen] = useState<string | null>(null);
  const [files, setFiles] = useState(known);
  const [busy, start] = useTransition();
  const run = useRunAction();
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(page);
  const timer = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const focus = useRef<string | null>(null);

  const tell = useCallback((block?: string | null) => frame.current?.contentWindow?.postMessage({ type: DRAFT_SAVED, block }, window.location.origin), []);

  /** Saves one after the other, always with the newest page, so a slow save can't overwrite a later one. */
  const save = useCallback(() => {
    timer.current = 0;
    queue.current = queue.current.then(async () => {
      const r = await saveClientPageDraft(projectId, latest.current).catch(() => null);
      if (timer.current) return;
      setState(r?.ok ? "saved" : "failed");
      if (r?.ok) {
        tell(focus.current);
        focus.current = null;
      }
    });
  }, [projectId, tell]);

  const change = useCallback(
    (next: ClientPage, block?: string) => {
      latest.current = next;
      if (block) focus.current = block;
      setPage(next);
      setDirty(true);
      setState("saving");
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(save, 450);
    },
    [save],
  );

  useEffect(() => {
    // Leaving mid-edit still saves the last few keystrokes.
    const flush = () => {
      if (!timer.current) return;
      window.clearTimeout(timer.current);
      save();
    };
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [save]);

  const custom = page.blocks.filter((b) => b.type !== "section").length;
  function add(type: CustomBlock["type"]) {
    const b = fresh(type);
    setOpen(b.id);
    change({ ...page, blocks: [b, ...page.blocks] }, b.id);
  }
  const settle = async () => {
    window.clearTimeout(timer.current);
    timer.current = 0;
    await queue.current;
  };

  const publish = () =>
    start(async () => {
      await settle();
      await run(() => publishClientPage(projectId, latest.current), { after: () => (setPage((p) => readPage(p)), setDirty(false), setState("idle"), tell()) });
    });
  const undo = () =>
    start(async () => {
      await settle();
      await run(() => discardClientPageDraft(projectId), {
        confirm: { title: "Undo these changes?", body: `The page goes back to what ${first} sees now.`, confirmLabel: "Undo changes", tone: "danger" },
        after: () => {
          latest.current = published;
          setPage(published);
          setDirty(false);
          setState("idle");
          setOpen(null);
          tell();
        },
      });
    });

  const sharing = page.blocks.flatMap((b) => (b.type === "file" ? files.filter((f) => f.id === b.fileId && !f.shared) : []));
  return (
    <>
      <Topbar
        actions={
          <>
            <span className="cpage__state" role="status">{state === "saving" ? "Saving…" : state === "failed" ? "Not saved. Check your connection" : dirty ? "Not published yet" : ""}</span>
            {dirty && <button type="button" className="btn btn--outline cpage__undo" onClick={undo} disabled={busy}>Undo</button>}
            <a className="tpill cpage__look" href={`/p/${token}?draft=1`} target="_blank" rel="noreferrer"><IconEye className="ti" size={16} aria-hidden />Preview</a>
            <button type="button" className="btn btn--primary" onClick={publish} disabled={busy || !dirty} aria-busy={busy}>{busy ? "Working…" : "Publish"}</button>
          </>
        }
      >
        <Link className="tpill" href={`/app/projects/${projectId}`}><IconArrowLeft className="ti" size={14} aria-hidden /><span className="truncate">{projectName}</span></Link>
      </Topbar>
      <div className="cpage">
        <div className="cpage__side">
          <div className="cpage__head">
            <h1>{first === "your client" ? "Client page" : `${first}'s page`}</h1>
            <InfoTip>Drag parts into the order you want, hide what you don&apos;t need, and add your own notes, photos, PDFs and links. Anything {first} has to decide always shows first.</InfoTip>
          </div>
          <div className="cpage__add" role="group" aria-label="Add to the page">
            {ADD.map(({ type, label, icon: Icon }) => (
              <button key={type} type="button" onClick={() => add(type)} disabled={custom >= MAX_BLOCKS}><Icon className="ti" size={18} aria-hidden />{label}</button>
            ))}
          </div>
          <BlockList
            blocks={page.blocks}
            onChange={(blocks: Block[], id?: string) => change({ ...page, blocks }, id)}
            open={open}
            onOpen={setOpen}
            off={off}
            photos={photos}
            files={files}
            onUploaded={(f) => setFiles((l) => [f, ...l])}
            projectId={projectId}
            token={token}
          />
          <label className="toggle-row cpage__cover">
            <span><span className="t-ui">Cover page on the quote PDF</span><span className="t-caption muted">Your logo, the job&apos;s name and its artwork</span></span>
            <input type="checkbox" className="switch-input" checked={Boolean(page.cover)} onChange={(e) => change({ blocks: page.blocks, ...(e.target.checked ? { cover: true } : {}) })} />
          </label>
          {sharing.length > 0 && <p className="cpage__note">Publishing shares {sharing.map((f) => f.name).join(", ")} with {first}.</p>}
          <button type="button" className="cpage__reset" onClick={() => (setOpen(null), change({ ...standardPage(), blocks: [...page.blocks.filter((b) => b.type !== "section"), ...standardPage().blocks], ...(page.cover ? { cover: true } : {}) }))}>Put the sections back in the usual order</button>
        </div>
        <PagePreview ref={frame} token={token} />
      </div>
    </>
  );
}
