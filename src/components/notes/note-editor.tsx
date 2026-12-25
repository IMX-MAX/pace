"use client";

import "@milkdown/crepe/theme/common/style.css";
import "@/styles/notes.css";
import { blockEditConfig } from "./slash-menu";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveNote } from "@/app/actions/notes";
import { deleteNote } from "@/app/actions/private";
import { Page, Topbar } from "@/components/app/topbar";
import { useRunAction } from "@/components/ui/use-run-action";
import { fmtStamp } from "@/lib/dates";
import { IconArrowLeft, IconLockFilled, IconTrash } from "@/lib/icons";

type Status = "saved" | "saving" | "unsaved" | "error";
const DELAY = 700;

/** Full-page Markdown note. Milkdown Crepe edits Markdown directly; changes autosave. */
export function NoteEditor({ id, project, title: initialTitle, body, author, updatedAt }: { id: string; project: { id: string; name: string }; title: string; body: string; author: string | null; updatedAt: string }) {
  const router = useRouter();
  const run = useRunAction();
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
    const root = host.current;
    if (!root) return;
    let crepe: import("@milkdown/crepe").Crepe | null = null;
    let disposed = false;
    // What the editor last reported, to catch keystrokes it hasn't reported yet when you leave.
    let seen: string | null = null;
    import("@milkdown/crepe").then(async ({ Crepe }) => {
      if (disposed) return;
      crepe = new Crepe({
        root,
        // Not the `body` prop: a page kept alive and shown again must reopen with the latest text.
        defaultValue: latest.current.body,
        features: { [Crepe.Feature.AI]: false, [Crepe.Feature.Latex]: false, [Crepe.Feature.ImageBlock]: false, [Crepe.Feature.TopBar]: false },
        featureConfigs: {
          [Crepe.Feature.Placeholder]: { text: "Type / for headings, lists, checklists, tables and code…", mode: "doc" },
          [Crepe.Feature.BlockEdit]: blockEditConfig(),
        },
      });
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
