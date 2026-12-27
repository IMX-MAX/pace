"use client";

import Link from "next/link";
import { useState } from "react";

export type FeedCard = { href: string; group: string; label: string; meta: string; title: string; summary: string; art: React.ReactNode; pinned?: boolean };

type CardFeedProps = {
  cards: FeedCard[];
  /** Choices after "All". */
  filters: { value: string; label: string }[];
  label: string;
  rss: string;
};

/** A filterable list: the first card runs the full width, the rest sit three across. */
export function CardFeed({ cards, filters, label, rss }: CardFeedProps) {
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
        <a className="mono listing__rss" href={rss}>
          RSS
        </a>
      </div>
      {/* Keyed by the choice, so a new set of cards comes in together. */}
      <div className="listing__grid" key={group}>
        {shown.map((c, i) => (
          <GuideCard key={c.href} card={c} lead={i === 0} />
        ))}
      </div>
    </section>
  );
}

export function GuideCard({ card, lead }: { card: FeedCard; lead?: boolean }) {
  return (
    <Link href={card.href} className="gcard" data-lead={lead || undefined}>
      <div className="gcard__art" aria-hidden>
        {card.art}
      </div>
      <div className="gcard__text">
        <p className="mono">
          {card.pinned && <b>Pinned</b>}
          <span>{card.label}</span>
          <span>{card.meta}</span>
        </p>
        <h2>{card.title}</h2>
        <p>{card.summary}</p>
      </div>
    </Link>
  );
}
