"use client";

import Link from "next/link";
import { useState } from "react";
import { CopyLink } from "@/components/app/copy-link";
import { Segmented } from "@/components/ui/segmented";
import { IconArrowRight, IconCircleCheckFilled } from "@/lib/icons";

export type QueueItem = { key: string; title: string; detail: string; href: string; action: string };
export type WaitItem = { key: string; title: string; detail: string; since: string; href: string; token: string; first: string };
type Tab = "you" | "clients";

const FEW = 6;

/** What can move today: things only you can clear, and things to chase. */
export function WorkQueue({ yours, theirs }: { yours: QueueItem[]; theirs: WaitItem[] }) {
  const [tab, setTab] = useState<Tab>(!yours.length && theirs.length ? "clients" : "you");
  const [all, setAll] = useState(false);
  const total = tab === "you" ? yours.length : theirs.length;
  const cut = all ? total : FEW;
  return (
    <section className="card dash-panel rise">
      <header className="dash-panel__head">
        <h2>Up next</h2>
        <span className="spacer" />
        <Segmented label="Whose turn" value={tab} onChange={(v) => (setTab(v), setAll(false))} options={[{ value: "you", label: `Needs you ${yours.length}` }, { value: "clients", label: `Waiting on clients ${theirs.length}` }]} />
      </header>
      <div className="view-swap" key={tab}>
        {total === 0 && (
          <p className="dash-panel__clear">
            <IconCircleCheckFilled className="ti" size={16} aria-hidden />
            {tab === "you" ? "You're caught up. Nothing needs you right now." : "Nothing is waiting on clients. Every job can keep moving."}
          </p>
        )}
        {tab === "you" &&
          yours.slice(0, cut).map((t) => (
            <Link key={t.key} href={t.href} className="dash-row">
              <span className="dash-row__ring" aria-hidden />
              <span className="dash-row__text">
                <b className="truncate">{t.title}</b>
                <span className="truncate">{t.detail}</span>
              </span>
              <span className="dash-row__go">
                {t.action}
                <IconArrowRight className="ti" size={13} aria-hidden />
              </span>
            </Link>
          ))}
        {tab === "clients" &&
          theirs.slice(0, cut).map((w) => (
            <div key={w.key} className="dash-row">
              <span className="dash-row__ring" data-wait="" aria-hidden />
              <Link href={w.href} className="dash-row__text">
                <b className="truncate">{w.title}</b>
                <span className="truncate">{w.detail}</span>
              </Link>
              <span className="dash-row__when">{w.since}</span>
              <CopyLink token={w.token} className="btn btn--outline btn--sm" label="Nudge" showIcon={false} toastText={`Link copied. Send it to ${w.first} as a reminder`} />
            </div>
          ))}
        {total > FEW && (
          <button type="button" className="dash-panel__more" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `Show all ${total}`}
          </button>
        )}
      </div>
    </section>
  );
}
