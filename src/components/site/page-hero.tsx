import { Words } from "./words";

type PageHeroProps = { eyebrow: string; title: string; lead?: string; children?: React.ReactNode };

export function PageHero({ eyebrow, title, lead, children }: PageHeroProps) {
  return (
    <section className="phero">
      <div className="wrap">
        <span className="eyebrow rise">{eyebrow}</span>
        <Words as="h1" text={title} />
        {lead ? <p className="rise" style={{ "--i": 1 } as React.CSSProperties}>{lead}</p> : null}
        {children ? <div className="phero__cta rise" style={{ "--i": 2 } as React.CSSProperties}>{children}</div> : null}
      </div>
    </section>
  );
}
