import { DitherScene } from "@/components/art/dither-scene";
import { artOf } from "@/lib/job-art";
import { HEX_COLOR } from "@/content/branding";
import { SignatureInk } from "@/components/signing/signature-mark";
import type { SharedRecord } from "@/server/queries/project";
import type { PaperDoc, PaperOrg } from "./paper-doc";

/** A quote, invoice or bill as it looks on letter paper. When one is on the page, printing prints only this (styles/paper.css). */
export function Paper({ doc, org, r }: { doc: PaperDoc; org: PaperOrg; r: Pick<SharedRecord, "project" | "client"> }) {
  const brand = org.brandColor && HEX_COLOR.test(org.brandColor) ? org.brandColor : "#191918";
  const contact = [org.phone, org.email, org.website?.replace(/^https?:\/\//i, "").replace(/\/$/, ""), doc.taxed && org.taxNumber && `GST/HST ${org.taxNumber}`].filter(Boolean);
  const [what, from, amount] = doc.columns;
  const cover = doc.heading === "Quote" && Boolean(r.project.clientPage?.cover);
  return (
    <article className="paper" style={{ "--paper-brand": brand } as React.CSSProperties}>
      {cover && (
        <section className="paper__cover">
          <div className="paper__cover-art" aria-hidden><DitherScene scene={artOf(r.project)} /></div>
          <div className="paper__cover-org">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {org.logoType ? <img src={`/api/logo/${org.id}?v=${org.updatedAt.getTime()}`} alt={org.name} /> : <b>{org.name}</b>}
          </div>
          <div className="paper__cover-title"><b>{r.project.name}</b><span>{[r.client && `For ${r.client.name}`, r.project.address].filter(Boolean).join(", ")}</span></div>
          <div className="paper__cover-foot"><span>{doc.heading} {doc.number}</span><span>{doc.dates[0]?.[1]}</span></div>
        </section>
      )}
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
      {doc.terms && <section className="paper__terms"><h2>Terms</h2><p>{doc.terms}</p></section>}
      {doc.sign && (
        <div className="paper__sign">
          <div>
            {doc.sign === "blank" ? <div className="paper__sign-blank" /> : <SignatureInk path={doc.sign.path} name={doc.sign.name} />}
            <div className="paper__sign-line">{doc.sign === "blank" ? "Signature and date" : <><b>{doc.sign.name}</b>Signed {doc.sign.date}</>}</div>
          </div>
        </div>
      )}
      <p className="paper__foot">{doc.foot}</p>
    </article>
  );
}
