"use client";

import "@milkdown/crepe/theme/common/style.css";
import "@/styles/notes.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { addFile } from "@/app/actions/files";
import { createNote, saveNote } from "@/app/actions/notes";
import { deleteNote } from "@/app/actions/private";
import { Page, Topbar } from "@/components/app/topbar";
import { useRunAction } from "@/components/ui/use-run-action";
import { useToast } from "@/components/ui/toast";
import { FILE_TYPES, fmtBytes, MAX_FILE_BYTES } from "@/content/worksite";
import { fmtStamp } from "@/lib/dates";
import { IconArrowLeft, IconFileText, IconLockFilled, IconTrash } from "@/lib/icons";
import type { Bridge, NoteFile } from "./block-views";

type Status = "saved" | "saving" | "unsaved" | "error";
const DELAY = 700;

type NoteEditorProps = {
  id: string;
  project: { id: string; name: string };
  title: string;
  body: string;
  author: string | null;
  updatedAt: string;
  /** The job's other notes and files, which this one can link to. */
  notes: { id: string; title: string }[];
  files: NoteFile[];
  /** The note this one was made in, if any. */
  parent: { id: string; title: string } | null;
};

/** Full-page Markdown note. Milkdown Crepe edits Markdown directly; changes autosave. */
export function NoteEditor({ id, project, title: initialTitle, body, author, updatedAt, notes, files, parent }: NoteEditorProps) {
  const router = useRouter();
  const run = useRunAction();
  const toast = useToast();
  const bridge = useRef<Bridge>(null);
  const host = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<Status>("saved");
  const [ready, setReady] = useState(false);
  const latest = useRef({ title: initialTitle, body });
  const timer = useRef<number | undefined>(undefined);
  const inflight = useRef<Promise<unknown> | null>(null);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    setStatus("saving");
    const snapshot = { ...latest.current };
    const p = saveNote(id, snapshot).catch(() => ({ ok: false as const, error: "offline" }));
    inflight.current = p;
    const r = await p;
    if (inflight.current !== p) return;
    inflight.current = null;
    setStatus(r.ok ? (snapshot.title === latest.current.title && snapshot.body === latest.current.body ? "saved" : "unsaved") : "error");
  }, [id]);

  const schedule = useCallback(() => {
    setStatus("unsaved");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, DELAY);
  }, [flush]);

  useEffect(() => {
    const b = bridge.current;
    if (!b) return;
    for (const n of notes) b.notes.set(n.id, n.title);
    b.files = new Map(files.map((f) => [f.id, f]));
    b.watchers.forEach((redraw) => redraw());
  }, [notes, files]);

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    let crepe: import("@milkdown/crepe").Crepe | null = null;
    let disposed = false;
    // What the editor last reported, to catch keystrokes it hasn't reported yet when you leave.
    let seen: string | null = null;
    const links: Bridge = {
      notes: new Map(notes.map((n) => [n.id, n.title])),
      files: new Map(files.map((f) => [f.id, f])),
      watchers: new Set(),
      accept: Object.keys(FILE_TYPES).map((e) => `.${e}`).join(","),
      open: (href) => router.push(href),
      async upload(file) {
        if (file.size > MAX_FILE_BYTES) {
          toast(`${file.name} is ${fmtBytes(file.size)}. Files can be up to 4 MB.`);
          return null;
        }
        const form = new FormData();
        form.set("projectId", project.id);
        form.set("kind", "other");
        form.set("file", file);
        const r = await addFile(form).catch(() => null);
        if (!r?.ok) {
          toast(r?.error ?? "We couldn't reach Pace. Check your connection and try again.");
          return null;
        }
        const added = { id: r.data.id, name: file.name.slice(-160), size: fmtBytes(file.size) };
        links.files.set(added.id, added);
        return added;
      },
    };
    bridge.current = links;
    // The editor is large, so it and its blocks load with the page rather than with the app.
    Promise.all([import("@milkdown/crepe"), import("./blocks"), import("./slash-menu"), import("katex"), import("@codemirror/language-data")]).then(async ([{ Crepe }, { insertBlock, noteBlocks }, { blockEditConfig }, { default: katex }, { languages }]) => {
      if (disposed) return;
      const addPage: Parameters<typeof blockEditConfig>[0] = async (ctx, kind) => {
        const r = await createNote(project.id).catch(() => null);
        if (disposed) return;
        if (!r?.ok) return toast(r?.error ?? "We couldn't reach Pace. Check your connection and try again.");
        links.notes.set(r.data.id, "");
        insertBlock(ctx, "pace_embed", { kind, href: `/app/projects/${project.id}/notes/${r.data.id}`, title: "Untitled" });
      };
      crepe = new Crepe({
        root,
        // Not the `body` prop: a page kept alive and shown again must reopen with the latest text.
        defaultValue: latest.current.body,
        features: { [Crepe.Feature.AI]: false, [Crepe.Feature.Latex]: false, [Crepe.Feature.ImageBlock]: false, [Crepe.Feature.TopBar]: false },
        featureConfigs: {
          [Crepe.Feature.Placeholder]: { text: "Type / for headings, toggles, pages, files, sketches and more…", mode: "doc" },
          [Crepe.Feature.BlockEdit]: blockEditConfig(addPage),
          [Crepe.Feature.CodeMirror]: {
            languages,
            renderPreview: (language, content) => (language.toLowerCase() === "latex" && content.trim() ? katex.renderToString(content, { displayMode: true, throwOnError: false }) : null),
          },
        },
      });
      crepe.editor.use(noteBlocks(links));
      crepe.on((l) =>
        l.markdownUpdated((_, md, prev) => {
          seen = md;
          if (md === prev) return;
          latest.current.body = md;
          schedule();
        }),
      );
      await crepe.create();
      if (disposed) return void crepe.destroy();
      seen = crepe.getMarkdown();
      setReady(true);
    });
    return () => {
      disposed = true;
      // Change events arrive a moment late, so read the text directly before the editor goes.
      const now = seen === null ? null : crepe?.getMarkdown();
      if (now != null && now !== seen) {
        latest.current.body = now;
        schedule(); // the effect below saves whatever is still pending
      }
      void crepe?.destroy();
    };
    // The editor owns its content after mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const draft = latest;
    const warn = (e: BeforeUnloadEvent) => {
      if (timer.current !== undefined || inflight.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (timer.current !== undefined) {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        void saveNote(id, draft.current);
      }
    };
  }, [id]);

  const label = { saved: "Saved", saving: "Saving…", unsaved: "Editing…", error: "Couldn't save. Retrying when you type" }[status];

  return (
    <>
      <Topbar
        actions={
          <>
            <span className={`t-caption note-status note-status--${status}${status === "saving" ? " text-shimmer" : ""}`} role="status">{label}</span>
            <button
              type="button"
              className="icon-btn"
              aria-label="Delete note"
              onClick={() =>
                run(() => deleteNote(id), {
                  confirm: { title: "Delete this note?", body: "Your team won't be able to get it back.", confirmLabel: "Delete", tone: "danger" },
                  after: () => router.push(`/app/projects/${project.id}?tab=quote`),
                })
              }
            >
              <IconTrash className="ti" size={16} aria-hidden />
            </button>
          </>
        }
      >
        <Link className="tpill" href={`/app/projects/${project.id}`}><IconArrowLeft className="ti" size={14} aria-hidden />{project.name}</Link>
        {parent && <Link className="tpill" href={`/app/projects/${project.id}/notes/${parent.id}`}><IconFileText className="ti" size={14} aria-hidden /><span className="truncate">{parent.title}</span></Link>}
      </Topbar>
      <Page>
        <article className="note-doc rise">
          <input
            className="note-doc__title"
            value={title}
            placeholder="Untitled"
            maxLength={140}
            aria-label="Note title"
            onChange={(e) => {
              setTitle(e.target.value);
              latest.current.title = e.target.value;
              schedule();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "ArrowDown") {
                e.preventDefault();
                host.current?.querySelector<HTMLElement>(".ProseMirror")?.focus();
              }
            }}
          />
          <div className="note-doc__meta t-caption muted"><IconLockFilled className="ti" size={12} aria-hidden />Internal note · only your team sees it{author ? ` · ${author}` : ""} · edited {fmtStamp(new Date(updatedAt))}</div>
          <div ref={host} className={`note-doc__body${ready ? "" : " skel"}`} />
        </article>
      </Page>
    </>
  );
}
