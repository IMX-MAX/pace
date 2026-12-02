import {
  IconCircleCheckFilled,
  IconFileDollarFilled,
  IconHammer,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconLink,
  IconLockFilled,
  IconReceiptFilled,
  type Icon,
} from "@tabler/icons-react";

type Point = { icon: Icon; title: string; body: string };

const contractor: Point[] = [
  { icon: IconLayoutDashboardFilled, title: "Every job at a glance", body: "Active jobs, quotes waiting for approval and the client decisions that could hold up work." },
  { icon: IconFileDollarFilled, title: "Itemized quotes in minutes", body: "Sections, line items and a payment schedule your client can approve from their phone." },
  { icon: IconLockFilled, title: "Private job costs", body: "Receipts, internal notes and margins never show up on the client link." },
];

const client: Point[] = [
  { icon: IconLink, title: "One link, no account", body: "The same page from first quote to final walkthrough." },
  { icon: IconCircleCheckFilled, title: "Decide with the full picture", body: "Work, price difference and schedule effect before you approve anything." },
  { icon: IconReceiptFilled, title: "A bill you can trace", body: "Every dollar maps to the original quote or an extra you approved." },
];

function Side({ label, icon: BadgeIcon, points, delay }: { label: string; icon: Icon; points: Point[]; delay?: number }) {
  return (
    <div className="card side" data-reveal style={{ "--d": delay ?? 0 } as React.CSSProperties}>
      <span className="badge badge--outline" style={{ alignSelf: "flex-start" }}>
        <BadgeIcon className="ti" size={16} aria-hidden />
        {label}
      </span>
      <ul className="side__list">
        {points.map(({ icon: PointIcon, title, body }) => (
          <li key={title}>
            <span className="side__ico">
              <PointIcon className="ti" size={16} aria-hidden />
            </span>
            <div>
              <b>{title}</b>
              {body}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BothSides() {
  return (
    <div className="split">
      <Side label="For contractors" icon={IconHammer} points={contractor} />
      <Side label="For clients" icon={IconHomeFilled} points={client} delay={1} />
    </div>
  );
}

export function Stats() {
  return (
    <div className="stats" data-reveal style={{ marginTop: 60 }}>
      <div><b data-count="9" data-suffix=" days">9 days</b><span>faster change approvals on average</span></div>
      <div><b data-count="72" data-prefix="−" data-suffix="%">−72%</b><span>fewer &quot;what&apos;s next?&quot; calls and texts</span></div>
      <div><b>$0</b><span>in disputed invoice lines last quarter</span></div>
    </div>
  );
}

export function Testimonial() {
  return (
    <figure className="quote-block" data-reveal style={{ margin: 0 }}>
      <blockquote>
        “My clients used to screenshot texts to argue about extras. Now they open one link, tap approve, and the bill writes itself.”
      </blockquote>
      <figcaption>
        <span className="avatar">SO</span>
        <span>
          <b style={{ color: "var(--foreground)", fontWeight: 600 }}>Sam Okafor</b> · Northline Renovations, Toronto
        </span>
      </figcaption>
    </figure>
  );
}
