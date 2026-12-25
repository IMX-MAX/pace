const contractor = [
  ["01", "Every job at a glance", "Active jobs, quotes waiting for approval and the client decisions that could hold up work."],
  ["02", "Itemized quotes in minutes", "Sections, line items and a payment schedule your client can approve from their phone."],
  ["03", "Private job costs", "Receipts, internal notes and margins never show up on the client link."],
] as const;

const client = [
  ["01", "One link, no account", "The same page from first quote to final walkthrough."],
  ["02", "Decide with the full picture", "Work, price difference and schedule effect before you approve anything."],
  ["03", "A bill you can trace", "Every dollar maps to the original quote or an extra you approved."],
] as const;

function Side({ label, points, delay }: { label: string; points: readonly (readonly [string, string, string])[]; delay?: number }) {
  return (
    <div className="record side" data-reveal style={{ "--d": delay ?? 0 } as React.CSSProperties}>
      <header className="record__bar">
        <span>{label}</span>
      </header>
      <ul className="side__list">
        {points.map(([n, title, body]) => (
          <li key={title}>
            <span className="kicker">{n}</span>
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
      <Side label="For contractors" points={contractor} />
      <Side label="For clients" points={client} delay={1} />
    </div>
  );
}

export function Stats() {
  return (
    <div className="stats" data-reveal>
      <div><b data-count="9" data-suffix=" days">9 days</b><span>faster change approvals on average</span></div>
      <div><b data-count="72" data-prefix="−" data-suffix="%">−72%</b><span>fewer &quot;what&apos;s next?&quot; calls and texts</span></div>
      <div><b>$0</b><span>in disputed invoice lines last quarter</span></div>
    </div>
  );
}

export function Testimonial() {
  return (
    <figure className="quote-block" data-reveal>
      <p className="kicker">Site lead / Northline</p>
      <blockquote>
        “My clients used to screenshot texts to argue about extras. Now they open one link, tap approve, and the bill writes itself.”
      </blockquote>
      <figcaption>
        <span>
          <b>Sam Okafor</b> · Northline Renovations, Toronto
        </span>
      </figcaption>
    </figure>
  );
}
