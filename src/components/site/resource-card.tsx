import { IconArrowRight, IconBookFilled, IconChecklist, IconClockFilled, IconTemplate } from "@tabler/icons-react";
import Link from "next/link";
import { kindLabel, type Resource } from "@/content/resources";

const kindIcon = { guide: IconBookFilled, template: IconTemplate, checklist: IconChecklist };

export function ResourceCard({ r, delay = 0 }: { r: Resource; delay?: number }) {
  const Icon = kindIcon[r.kind];
  return (
    <Link href={`/resources/${r.slug}`} className="rcard" data-reveal style={{ "--d": delay } as React.CSSProperties}>
      <span className="rcard__tag">
        <Icon className="ti" size={14} aria-hidden />
        {kindLabel[r.kind]}
      </span>
      <h3>{r.title}</h3>
      <p>{r.summary}</p>
      <span className="rcard__meta">
        <IconClockFilled className="ti" size={13} aria-hidden style={{ marginLeft: 0 }} />
        {r.minutes} min read
        <IconArrowRight className="ti" size={16} aria-hidden />
      </span>
    </Link>
  );
}
