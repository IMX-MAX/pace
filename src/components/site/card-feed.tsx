"use client";

import Link from "next/link";
import { useState } from "react";

export type FeedCard = { href: string; group: string; label: string; meta: string; title: string; summary: string; art: React.ReactNode; pinned?: boolean };

type CardFeedProps = {
  cards: FeedCard[];
  /** Choices after "All". */
  filters: { value: string; label: string }[];
  label: string;
  aside?: React.ReactNode;
};

/** A filterable list: the first card runs the full width, the rest sit three across. */
export function CardFeed({ cards, filters, label, aside }: CardFeedProps) {
  const [group, setGroup] = useState("all");
  const shown = cards.filter((c) => group === "all" || c.group === group);
  return (
    <section className="listing wrap">
      <div className="listing__bar">
        <div className="toggle" role="group" aria-label={label}>
          {[{ value: "all", label: "All" }, ...filters].map((f) => (
            <button key={f.value} type="button" aria-pressed={group === f.value} onClick={() => setGroup(f.value)}>
              {f.label}
            </button>
          ))}
        </div>
        {aside}
      </div>
      <div className="listing__grid">
        {shown.map((c, i) => (
          <Link key={c.href} href={c.href} className="fcard" data-lead={i === 0 ? "" : undefined}>
            <div className="fcard__text">
              <p className="mono">
                {c.pinned && <b>Pinned</b>}
                {c.label} <i>/</i> {c.meta}
              </p>
              <h2>{c.title}</h2>
              <p>{c.summary}</p>
            </div>
            <div className="fcard__art" aria-hidden>
              {c.art}
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
