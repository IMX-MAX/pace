import { readPrefs } from "@/content/preferences";
import { ChangeCard } from "@/components/app/change-card";
import { History } from "@/components/app/history";
import { Ledger } from "@/components/app/ledger";
import { PhotoGrid } from "@/components/app/photo-grid";
import { Timeline } from "@/components/app/timeline";
import { PortalBill } from "./portal-bill";
import { ScheduleBoard } from "@/components/schedule/schedule-board";
import { fmtDay, fmtStampDay } from "@/lib/dates";
import { cents } from "@/lib/money";
import type { Portal } from "@/server/queries/portal";
import { ApproveQuoteButton, ChangeButtons, ChoiceButtons } from "./portal-actions";

export function PortalBody({ p, token, preview }: { p: Portal; token: string; preview: boolean }) {
  const { project, client, quote, totals } = p;
  const first = client?.name.split(" ")[0] ?? "there";
  const approved = quote?.status === "approved";
  const awaitingQuote = quote && ["sent", "viewed"].includes(quote.status);
  const pending = p.changes.filter((c) => c.status === "pending");
  const toDecide = pending.length + p.openDecisions.length + (awaitingQuote ? 1 : 0);
  const shifted = totals.days;
  const headline = project.clientHeadline || (p.current ? `${p.current.name} is underway.` : approved ? "Your quote is approved. Work starts soon." : awaitingQuote ? "Your quote is ready to review." : "Your project is being set up.");

  return (
    <>
      <section className="card client__hero rise">
        <div className="row" style={{ flexWrap: "wrap", gap: 8 }}>
          <span className="t-caption muted">{project.name}</span>
          <span className="spacer" />
          <span className="badge badge--outline">Private link · no account needed</span>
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
          <div className="stat"><b className="truncate">{p.current?.name ?? "Not started"}</b><span>happening now</span></div>
          <div className="stat"><b className="truncate">{p.next ? `${p.next.name} · ${fmtDay(p.next.startsOn)}` : "—"}</b><span>what happens next</span></div>
          <div className="stat"><b>{toDecide}</b><span>need{toDecide === 1 ? "s" : ""} your decision</span></div>
        </div>
      </section>

      {toDecide > 0 && <div className="section__head" style={{ margin: "20px 0 0" }}><h2 className="t-heading" style={{ margin: 0 }}>Needs your decision</h2></div>}
      {awaitingQuote && (
        <div className="card change">
          <div className="row"><span className="mono t-caption muted">{quote.number}</span><span className="badge badge--wait">Awaiting your approval</span><span className="spacer" /><span className="t-caption muted">Sent {fmtStampDay(quote.sentAt)}</span></div>
          <div><div className="t-heading">Your quote: {cents(quote.total)}</div><div className="t-label muted" style={{ marginTop: 2 }}>{cents(quote.subtotal)} + {cents(quote.tax)} tax. See what&apos;s included below.</div></div>
          <div className="change__facts">
            {quote.milestones.map((m) => <div key={m.id} className="stat"><b className="num">{cents(m.amountCents)}</b><span>{m.label.toLowerCase()}</span></div>)}
          </div>
          {quote.allowLinkApproval && !preview && <div className="change__actions"><ApproveQuoteButton token={token} quoteId={quote.id} total={cents(quote.total)} /></div>}
          {!quote.allowLinkApproval && <div className="t-caption muted">Your contractor will confirm approval with you directly.</div>}
        </div>
      )}
      {pending.map((c) => (
        <ChangeCard key={c.id} change={c} agreed={totals.agreed} actions={preview ? undefined : <ChangeButtons token={token} id={c.id} newTotal={cents(totals.agreed + c.amountCents)} />} />
      ))}
      {p.openDecisions.map((d) => {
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

      <div className="client__grid">
        <div className="stack" style={{ gap: 12 }}>
          {quote && quote.status !== "draft" && (
            <div className="card card--stack">
              <div className="panel__head" style={{ paddingBottom: 12 }}>
                <h3>What&apos;s included</h3><span className="spacer" />
                <span className="t-caption muted">{approved ? `Quote approved ${fmtStampDay(quote.approvedAt)}` : `Quote ${quote.number}`}</span>
              </div>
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
          )}
          {p.org.portalShowPhotos && readPrefs(p.org.prefs).photos && <div className="card">
            <div className="panel__head"><h3>Latest photos</h3></div>
            <div className="panel__body"><PhotoGrid photos={p.photos.slice(0, 6)} token={token} empty="Photos from site show up here." /></div>
          </div>}
        </div>
        <div className="stack" style={{ gap: 12 }}>
          {p.invoice && p.invoice.status !== "draft" && <PortalBill invoice={p.invoice} payments={p.payments} />}
          {approved && (
            <div className="card">
              <div className="panel__head"><h3>Your total</h3><span className="spacer" /><span className="t-caption muted">Final bill traces to this</span></div>
              <Ledger totals={totals} approvedAt={quote.approvedAt} />
            </div>
          )}
          {p.org.portalShowTimeline && (
            <div className="card">
              <div className="panel__head"><h3>Timeline</h3></div>
              {p.phases.some((x) => x.startsOn) && <ScheduleBoard editable={false} dayWidth={28} projects={[{ id: p.project.id, name: p.project.name, phases: p.phases.map((x) => ({ id: x.id, name: x.name, startsOn: x.startsOn, endsOn: x.endsOn, status: x.status })) }]} />}
              {!p.phases.some((x) => x.startsOn) && <Timeline phases={p.phases} empty="Your contractor will add the schedule here." />}
            </div>
          )}
        </div>
      </div>

      {approved && p.org.portalShowHistory && (
        <div className="card">
          <div className="panel__head" style={{ paddingBottom: 4 }}><h3>Every change, and when</h3></div>
          <History changes={p.changes.filter((c) => c.status !== "withdrawn")} empty="No changes so far. If anything changes, it shows up here with the price and when you decided." />
        </div>
      )}
    </>
  );
}
