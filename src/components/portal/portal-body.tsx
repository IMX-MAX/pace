import type { ReactNode } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import { readPrefs } from "@/content/preferences";
import { SignatureMark } from "@/components/signing/signature-mark";
import { type Block, type ClientPage, layout, type SectionKey } from "@/lib/client-page";
import { changeDocument, fingerprint, quoteDocument } from "@/server/signing";
import { blockReady, CustomBlock } from "./custom-block";
import { ChangeCard } from "@/components/app/change-card";
import { History } from "@/components/app/history";
import { Ledger } from "@/components/app/ledger";
import { PhotoGrid } from "@/components/app/photo-grid";
import { PortalBill } from "./portal-bill";
import { ClientTimeline } from "./client-timeline";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import { artOf } from "@/lib/job-art";
import { PaperLink } from "@/components/paper/print-button";
import type { Portal } from "@/server/queries/portal";
import type { JobFile } from "@/server/queries/project";
import { FileList } from "@/components/app/job/file-list";
import { LogEntry } from "@/components/app/job/money";
import { dayInZone, todayString } from "@/lib/dates";
import { Shot } from "@/components/photos/marks-layer";
import { ChangeButtons, ChoiceButtons, PickButtons, SignQuote } from "./portal-actions";

/** Titles of the open questions holding up each phase. */
function blockers(decisions: { blocksPhaseId: string | null; title: string }[]) {
  const map = new Map<string, string[]>();
  for (const d of decisions) if (d.blocksPhaseId) map.set(d.blocksPhaseId, [...(map.get(d.blocksPhaseId) ?? []), d.title]);
  return map;
}

/** The client link with its layout settled, and the files its blocks may show. */
export type PageRecord = Portal & { page: ClientPage; blockFiles: JobFile[] };

export function PortalBody({ p, token, preview }: { p: PageRecord; token: string; preview: boolean }) {
  const { project, client, quote, totals } = p;
  const first = client?.name.split(" ")[0] ?? "there";
  const approved = quote?.status === "approved";
  const awaitingQuote = quote && ["sent", "viewed"].includes(quote.status);
  const pending = p.changes.filter((c) => c.status === "pending");
  const questions = readPrefs(p.org.prefs).decisions ? p.openDecisions : [];
  const picks = p.openSelections;
  const toDecide = pending.length + picks.length + questions.length + (awaitingQuote ? 1 : 0);
  // Unpaid invoices move onto the final bill once it is out, so the client is only asked once.
  const invoices = p.progressInvoices.filter((i) => i.status !== "rolled");
  const open = invoices.filter((i) => i.status === "sent").reduce((a, i) => a + i.amountCents, 0);
  const shifted = totals.days;
  const headline = project.clientHeadline || (p.current ? `${p.current.name} is underway.` : approved ? "Your quote is approved. Work starts soon." : awaitingQuote ? "Your quote is ready to review." : "Your project is being set up.");

  const shows = readPrefs(p.org.prefs);
  const mark = approved ? p.signatures.find((x) => x.quoteId === quote.id) : undefined;
  const marks = new Map(p.signatures.flatMap((x) => (x.changeOrderId ? [[x.changeOrderId, x] as const] : [])));
  const billOut = p.invoice && p.invoice.status !== "draft" ? p.invoice : null;
  const sections: Record<SectionKey, () => ReactNode> = {
    included: () =>
      quote && quote.status !== "draft" && (
            <div className="card card--stack">
              <div className="panel__head" style={{ paddingBottom: 12 }}>
                <h3>What&apos;s included</h3><span className="spacer" />
                <span className="t-caption muted">{approved ? `Quote approved ${fmtStampDay(quote.approvedAt)}` : `Quote ${quote.number}`}</span>
                <PaperLink icon href={`/p/${token}/print/quote`} label="Open the quote as a PDF" />
              </div>
              {mark && <div className="signed--row"><SignatureMark mark={mark} /></div>}
              {quote.sections.map((s, i) => (
                <details key={s.id} className="qsec" open={i === 0}>
                  <summary className="qsec__head"><span className="t-ui">{s.title}</span><span className="spacer" /><span className="num t-ui">{cents(s.totalCents)}</span></summary>
                  {s.items.map((it) => (
                    <div key={it.id} className="qline" style={{ gridTemplateColumns: quote.showUnitPrices ? "minmax(0,1fr) auto auto" : "minmax(0,1fr) auto" }}>
                      <span>{it.description}</span>
                      <span className="muted">{Number(it.quantity).toLocaleString()} {it.unit ?? ""}</span>
                      {quote.showUnitPrices && <span>{cents(it.totalCents)}</span>}
                    </div>
                  ))}
                </details>
              ))}
            </div>
      ),
    logs: () =>
      p.logs.length > 0 && (
            <div className="card">
              <div className="panel__head"><h3>From the site</h3><span className="spacer" /><span className="t-caption muted">Daily log</span></div>
              <div className="logs">
                {p.logs.slice(0, 5).map((l) => (
                  <LogEntry key={l.id} log={{ ...l, shared: undefined, author: null }}>
                    {p.org.portalShowPhotos && readPrefs(p.org.prefs).photos && p.photos.some((x) => dayInZone(x.takenAt ?? x.createdAt) === l.day) && (
                      <div className="log__photos">
                        {p.photos.filter((x) => dayInZone(x.takenAt ?? x.createdAt) === l.day).slice(0, 6).map((x) => <Shot key={x.id} src={`/api/photos/${x.id}?t=${token}`} alt={x.caption ?? "Site photo"} marks={x.marks} />)}
                      </div>
                    )}
                  </LogEntry>
                ))}
              </div>
            </div>
      ),
    photos: () =>
      p.org.portalShowPhotos && shows.photos && (
        <div className="card">
            <div className="panel__head"><h3>Photos</h3><span className="spacer" /><span className="t-caption muted">{p.photos.length} from site</span></div>
            <div className="panel__body"><PhotoGrid photos={p.photos} phases={new Map(p.phases.map((ph) => [ph.id, ph.name]))} token={token} limit={8} empty="Photos from site show up here." /></div>
          </div>
      ),
    invoices: () =>
      (invoices.length > 0 || billOut) && (
        <>
          {invoices.length > 0 && (
            <div className="card">
              <div className="panel__head"><h3>Invoices</h3><span className="spacer" />{open > 0 && <span className="badge badge--wait">{cents(open)} to pay</span>}</div>
              <div className="ledger">
                {invoices.map((i) => (
                  <div key={i.id} className="ledger__row">
                    <span className="truncate">{i.label}<span className="t-caption muted" style={{ display: "block" }}>{i.number} · {i.status === "paid" ? `paid ${fmtStampDay(i.paidAt)}` : i.dueOn && i.dueOn < todayString() ? `was due ${fmtDay(i.dueOn)}` : `due ${fmtDay(i.dueOn)}`}</span></span>
                    <span className={`badge ${i.status === "paid" ? "badge--good" : "badge--wait"}`}>{i.status === "paid" ? "Paid" : "To pay"}</span>
                    <b>{cents(i.amountCents)}</b>
                    <PaperLink icon href={`/p/${token}/print/${i.id}`} label={`Open ${i.number} as a PDF`} />
                  </div>
                ))}
              </div>
              {open > 0 && <p className="next__clear">Pay {p.org.name} the way you usually do. They&apos;ll mark it paid here.</p>}
            </div>
          )}
          {billOut && <PortalBill taxNumber={p.org.taxNumber} invoice={billOut} payments={p.payments} token={token} />}
        </>
      ),
    files: () =>
      p.files.length > 0 && (
            <div className="card">
              <div className="panel__head"><h3>Files</h3></div>
              <div className="panel__body"><FileList files={p.files.map((f) => ({ ...f, shared: undefined }))} token={token} /></div>
            </div>
      ),
    total: () =>
      approved && (
            <div className="card">
              <div className="panel__head"><h3>Your total</h3><span className="spacer" /><span className="t-caption muted">Your final bill will match this</span></div>
              <Ledger totals={totals} approvedAt={quote.approvedAt} taxRateBps={quote.taxRateBps} />
            </div>
      ),
    timeline: () =>
      p.org.portalShowTimeline && (
        <div className="card client__timeline">
          <div className="panel__head"><h3>Timeline</h3></div>
          <ClientTimeline phases={p.phases} waiting={blockers(questions)} finishesOn={project.finishesOn} />
        </div>
      ),
    history: () =>
      approved && p.org.portalShowHistory && (
        <div className="card">
          <div className="panel__head" style={{ paddingBottom: 4 }}><h3>Every change, and when</h3></div>
          <History changes={p.changes.filter((c) => c.status !== "withdrawn")} marks={marks} empty="No changes so far. If anything changes, it shows up here with the price and when you decided." />
        </div>
      ),
  };
  const order = new Map(p.page.blocks.map((b, i) => [b.id, i]));
  /** Each block remembers its place, so a phone shows them in the contractor's order and not column by column. */
  const place = (b: Block) => {
    if (b.type === "section" && b.hidden) return null;
    const inner = b.type === "section" ? sections[b.key]() : blockReady(b, p.photos, p.blockFiles) && <CustomBlock block={b} token={token} photos={p.photos} files={p.blockFiles} />;
    return inner ? <div key={b.id} className="client__block" data-block={b.id} style={{ "--at": order.get(b.id) } as React.CSSProperties}>{inner}</div> : null;
  };

  return (
    <>
      <section className="card client__hero rise">
        <div className="client__scene" aria-hidden><DitherScene scene={artOf(project)} /></div>
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="t-caption muted">{project.name}</span>
        </div>
        <h1 className="t-greeting" style={{ margin: 0 }}>Hi {first}, {headline.charAt(0).toLowerCase() + headline.slice(1)}</h1>
        {approved && (
          <div className="stack" style={{ gap: 6 }}>
            <div className="meter meter--primary big-meter"><span style={{ width: `${p.progress}%` }} /></div>
            <div className="row">
              <span className="t-caption">{p.progress}% complete</span>
              <span className="spacer" />
              <span className="t-caption muted">Finishes {fmtDay(project.finishesOn)}{shifted ? ` · moved ${shifted > 0 ? "+" : ""}${shifted} day${Math.abs(shifted) === 1 ? "" : "s"} by approved changes` : ""}</span>
            </div>
          </div>
        )}
        <div className="change__facts">
          <div className="stat"><b>{p.current?.name ?? "Not started"}</b><span>happening now</span></div>
          <div className="stat"><b>{p.next ? `${p.next.name} · ${fmtDay(p.next.startsOn)}` : "—"}</b><span>what happens next</span></div>
          <div className="stat"><b>{toDecide}</b><span>need{toDecide === 1 ? "s" : ""} your decision</span></div>
        </div>
      </section>

      {toDecide > 0 && <div className="section__head" style={{ margin: "20px 0 0" }}><h2 className="t-heading" style={{ margin: 0 }}>Needs your decision</h2></div>}
      {awaitingQuote && (
        <div className="card change">
          <div className="row"><span className="mono t-caption muted">{quote.number}</span><span className="badge badge--wait">Awaiting your approval</span><span className="spacer" /><span className="t-caption muted">Sent {fmtStampDay(quote.sentAt)}</span></div>
          <div><div className="t-heading">Your quote: {cents(quote.total)}</div><div className="t-label muted" style={{ marginTop: 2 }}>{quote.tax > 0 && `${cents(quote.subtotal)} + ${cents(quote.tax)} tax. `}See what&apos;s included below.</div></div>
          <div className="change__facts">
            {quote.milestones.map((m) => <div key={m.id} className="stat"><b className="num">{cents(m.amountCents)}</b><span>{m.label.toLowerCase()}</span></div>)}
          </div>
          {quote.allowLinkApproval && !preview && <div className="change__actions"><SignQuote token={token} quoteId={quote.id} seen={fingerprint(quoteDocument(quote, p.org.terms))} name={client?.name ?? ""} number={quote.number} total={quote.total} taxed={quote.tax > 0} terms={p.org.terms?.trim() || null} /></div>}
          {!quote.allowLinkApproval && <div className="t-caption muted">Your contractor will confirm approval with you directly.</div>}
        </div>
      )}
      {pending.map((c) => (
        <ChangeCard key={c.id} change={c} agreed={totals.agreed} actions={preview ? undefined : <ChangeButtons token={token} id={c.id} seen={fingerprint(changeDocument(c, totals.agreed))} name={client?.name ?? ""} amount={cents(c.amountCents, { sign: true })} newTotal={cents(totals.agreed + c.amountCents)} days={c.scheduleDays ? `${c.scheduleDays > 0 ? "+" : "−"}${Math.abs(c.scheduleDays)} day${Math.abs(c.scheduleDays) === 1 ? "" : "s"}` : null} />} />
      ))}
      {picks.map((x) => (
        <div key={x.id} className="card change">
          <div className="row">
            <span className="badge badge--wait">{x.dueOn ? `Pick by ${fmtDay(x.dueOn)}` : "Your pick"}</span>
            <span className="spacer" />
            <span className="t-caption muted">{cents(x.allowanceCents)} allowance in your quote</span>
          </div>
          <div><div className="t-heading">{x.title}</div>{x.detail && <div className="t-label muted" style={{ marginTop: 2 }}>{x.detail}</div>}</div>
          <PickButtons token={token} id={x.id} preview={preview} options={x.options.map((o) => ({ id: o.id, name: o.name, url: o.url, picture: o.picture ? `/api/options/${o.id}?t=${token}` : null, price: cents(o.priceCents), difference: o.priceCents === x.allowanceCents ? null : cents(o.priceCents - x.allowanceCents, { sign: true }) }))} />
        </div>
      ))}
      {questions.map((d) => {
        const blocks = p.phases.find((ph) => ph.id === d.blocksPhaseId);
        return (
          <div key={d.id} className="card change">
            <div className="row">
              {d.dueOn && <span className="badge badge--outline">Due {fmtDay(d.dueOn)}</span>}
              <span className="spacer" />
              {blocks && <span className="t-caption muted">Holds up {blocks.name}</span>}
            </div>
            <div><div className="t-heading">{d.title}</div><div className="t-label muted" style={{ marginTop: 2 }}>No cost difference.</div></div>
            {preview ? <div className="t-caption muted">{d.options.join(" / ")}</div> : <ChoiceButtons token={token} id={d.id} options={d.options} />}
          </div>
        );
      })}

      {layout(p.page.blocks).map((row, n) => {
        const main = row.main.map(place).filter(Boolean);
        const side = row.side.map(place).filter(Boolean);
        if (row.full) return place(row.full);
        if (!main.length && !side.length) return null;
        // With nothing beside it, a column gets the whole page.
        return (
          <div key={`row-${n}`} className="client__grid" data-one={!main.length || !side.length ? "" : undefined}>
            {main.length > 0 && <div className="stack client__col">{main}</div>}
            {side.length > 0 && <div className="stack client__col">{side}</div>}
          </div>
        );
      })}
    </>
  );
}
