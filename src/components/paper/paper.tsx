import { HEX_COLOR } from "@/content/branding";
import type { SharedRecord } from "@/server/queries/project";
import type { PaperDoc, PaperOrg } from "./paper-doc";

/** A quote, invoice or bill as it looks on letter paper. When one is on the page, printing prints only this (styles/paper.css). */
export function Paper({ doc, org, r }: { doc: PaperDoc; org: PaperOrg; r: Pick<SharedRecord, "project" | "client"> }) {
  const brand = org.brandColor && HEX_COLOR.test(org.brandColor) ? org.brandColor : "#191918";
  const contact = [org.phone, org.email, org.website?.replace(/^https?:\/\//i, "").replace(/\/$/, ""), doc.taxed && org.taxNumber && `GST/HST ${org.taxNumber}`].filter(Boolean);
  const [what, from, amount] = doc.columns;
  return (
    <article className="paper" style={{ "--paper-brand": brand } as React.CSSProperties}>
      <header className="paper__head">
        <div className="paper__from">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {org.logoType && <img src={`/api/logo/${org.id}?v=${org.updatedAt.getTime()}`} alt="" />}
          <b>{org.name}</b>
          {contact.map((c) => <span key={String(c)}>{c}</span>)}
        </div>
        <div className="paper__what">
          <h1>{doc.heading}</h1>
          <span>{doc.number}</span>
          {doc.stamp && <span className="paper__stamp">{doc.stamp}</span>}
        </div>
      </header>

      <dl className="paper__facts">
        <div><dt>For</dt><dd>{r.client?.name ?? "Client"}{r.client?.email && <span>{r.client.email}</span>}{r.client?.phone && <span>{r.client.phone}</span>}</dd></div>
        <div><dt>Job</dt><dd>{r.project.name}{r.project.address && <span>{r.project.address}</span>}</dd></div>
        {doc.dates.length > 0 && <div><dt>Dates</dt><dd className="paper__dates">{doc.dates.map(([k, v]) => <span key={k}>{k} {v}</span>)}</dd></div>}
      </dl>

      <table className="paper__lines">
        <thead><tr><th scope="col">{what}</th><th scope="col">{from}</th><th scope="col">{amount}</th></tr></thead>
        {doc.groups.map((g, n) => (
          <tbody key={n}>
            {g.title && <tr className="paper__group"><th scope="rowgroup" colSpan={2}>{g.title}</th><td>{g.total}</td></tr>}
            {g.lines.map((l, i) => <tr key={i}><td>{l.text}</td><td>{l.note}</td><td>{l.amount}</td></tr>)}
          </tbody>
        ))}
      </table>

      <div className="paper__end">
        {doc.schedule ? (
          <section className="paper__schedule">
            <h2>{doc.schedule.title}</h2>
            {doc.schedule.lines.map((l, i) => <div key={i}><span>{l.text}</span><span>{l.amount}</span></div>)}
          </section>
        ) : <span />}
        <section className="paper__sums">
          {doc.sums.map((s, i) => <div key={i} data-big={s.big ? "" : undefined}><span>{s.label}{s.note && <small>{s.note}</small>}</span><b>{s.amount}</b></div>)}
        </section>
      </div>
      <p className="paper__foot">{doc.foot}</p>
    </article>
  );
}
