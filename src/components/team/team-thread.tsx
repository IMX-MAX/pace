"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { addComment, deleteComment } from "@/app/actions/comments";
import { useRunAction } from "@/components/ui/use-run-action";
import { useToast } from "@/components/ui/toast";
import { fmtStamp } from "@/lib/dates";
import { IconArrowUp, IconMessageCircle, IconX } from "@/lib/icons";
import { type Person, readMentions } from "@/lib/mentions";
import type { CommentTarget, TeamComment } from "@/server/comments";
import { initials, MentionBox } from "./mention-box";

/** Who's reading: everyone who can be tagged, which one is you, and whether you run the company. */
export type Team = { people: Person[]; me: string; boss: boolean };

/** True once, when an alert's link points at this. Taking it back out of the address lets the same alert work twice. */
export function useNoted(id: string, onNoted: () => void) {
  const asked = useSearchParams().get("note") === id;
  const run = useRef(onNoted);
  useEffect(() => void (run.current = onNoted));
  useEffect(() => {
    if (!asked) return;
    run.current();
    const url = new URL(window.location.href);
    url.searchParams.delete("note");
    window.history.replaceState(null, "", url);
  }, [asked]);
}

/** Notes between teammates about one thing. Clients never get these. */
export function Thread({ target, comments, team, focus = false, onClose }: { target: CommentTarget; comments: TeamComment[]; team: Team; focus?: boolean; onClose?: () => void }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const run = useRunAction();
  const send = () => {
    const body = text.trim();
    if (!body || pending) return;
    start(async () => {
      const r = await addComment(target, body).catch(() => ({ ok: false as const, error: "We couldn't reach Pace. Check your connection and try again." }));
      if (r.ok) setText("");
      else toast(r.error);
    });
  };
  return (
    <div className="said">
      {comments.length > 0 && (
        <ul>
          {comments.map((c) => (
            <li key={c.id}>
              <span className="said__who" aria-hidden>{initials(c.author ?? "?")}</span>
              <div>
                <span className="said__by"><b>{c.authorId === team.me ? "You" : (c.author ?? "Someone who left")}</b> {fmtStamp(c.createdAt)}</span>
                <p>{readMentions(c.body, team.people).map((p, i) => (p.person ? <mark key={i} data-me={p.person.id === team.me ? "" : undefined}>{p.text}</mark> : p.text))}</p>
              </div>
              {(c.authorId === team.me || team.boss) && <button type="button" className="icon-btn said__x" aria-label="Delete note" onClick={() => run(() => deleteComment(c.id), { confirm: { title: "Delete this note?", body: "It goes away for the whole team.", confirmLabel: "Delete", tone: "danger" } })}><IconX className="ti" size={13} aria-hidden /></button>}
            </li>
          ))}
        </ul>
      )}
      <div className="said__new">
        <MentionBox value={text} onChange={setText} people={team.people.filter((p) => p.id !== team.me)} label="Note to your team" placeholder="Type @ to tag someone" autoFocus={focus} onSubmit={send} onEscape={onClose} />
        <button type="button" className="said__send" aria-label="Send" disabled={!text.trim() || pending} onClick={send}><IconArrowUp size={16} aria-hidden /></button>
      </div>
    </div>
  );
}

/** Nobody to talk to on a team of one, so nothing shows until there is. */
export const canTalk = (team: Team | undefined, comments: TeamComment[]) => Boolean(team && (team.people.length > 1 || comments.length));

/** A thread behind one small button, for places where most things have nothing to say about them. */
export function TeamNotes({ target, comments, team }: { target: CommentTarget; comments: TeamComment[]; team: Team }) {
  const [open, setOpen] = useState<"shut" | "read" | "write">(comments.length ? "read" : "shut");
  const root = useRef<HTMLDivElement>(null);
  useNoted(target.id, () => {
    setOpen("read");
    requestAnimationFrame(() => root.current?.scrollIntoView({ block: "center", behavior: "smooth" }));
  });
  if (!canTalk(team, comments)) return null;
  return (
    <div ref={root} className="notes-to-team">
      {open === "shut" ? (
        <button type="button" className="said__open" onClick={() => setOpen("write")}><IconMessageCircle size={15} aria-hidden />Note to your team</button>
      ) : (
        <Thread target={target} comments={comments} team={team} focus={open === "write"} onClose={comments.length ? undefined : () => setOpen("shut")} />
      )}
    </div>
  );
}
