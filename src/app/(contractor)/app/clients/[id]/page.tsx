import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ClientActions } from "@/components/app/client-actions";
import { CopyLink } from "@/components/app/copy-link";
import { JobBadge, QuoteBadge } from "@/components/app/status-badge";
import { Page, Topbar } from "@/components/app/topbar";
import { StoredIcon } from "@/components/ui/stored-icon";
import { fmtDay, fmtStamp, fmtStampDay, todayString } from "@/lib/dates";
import { daysLate, worstLate } from "@/lib/health";
import { IconArrowLeft, IconMail, IconPhone, IconPlus } from "@/lib/icons";
import { cents } from "@/lib/money";
import { loadClientDetail } from "@/server/queries/client-detail";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Client", robots: { index: false } };

export default async function ClientPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org }] = await Promise.all([params, requireMember()]);
  const detail = await loadClientDetail(org.id, id);
  if (!detail) notFound();
  const { client, jobs, archived, payments } = detail;
  const today = todayString();
  const first = client.name.split(" ")[0];
  const agreed = jobs.reduce((a, j) => a + j.agreed, 0);
  const paid = jobs.reduce((a, j) => a + j.paid, 0);
  const waiting = jobs.reduce((a, j) => a + j.job.waitingOnClient, 0);
  const name = (projectId: string) => jobs.find((j) => j.job.project.id === projectId)?.job.project.name ?? "Job";

  const history = [
    ...jobs.flatMap(({ job: j }) => [
      ...(j.quote?.sentAt ? [{ key: `qs-${j.quote.id}`, at: j.quote.sentAt, text: `Quote ${j.quote.number} sent`, job: j.project.id, amount: j.quote.total }] : []),
      ...(j.quote?.approvedAt ? [{ key: `qa-${j.quote.id}`, at: j.quote.approvedAt, text: `Quote ${j.quote.number} approved`, job: j.project.id, amount: j.quote.total }] : []),
      ...j.changes.filter((c) => c.status !== "withdrawn").map((c) => ({ key: c.id, at: c.decidedAt ?? c.sentAt, text: `CO-${c.number} ${c.status === "pending" ? "sent" : c.status} · ${c.title}`, job: j.project.id, amount: c.amountCents })),
    ]),
    ...payments.map((p) => ({ key: p.id, at: new Date(`${p.receivedOn}T12:00:00Z`), text: `Payment received · ${p.label}`, job: p.projectId, amount: p.amountCents })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 12);

  return (
    <>
      <Topbar actions={<Link className="tpill" href={`/app/projects/new?client=${client.id}`} style={{ textDecoration: "none" }}><IconPlus className="ti" size={16} aria-hidden />New job</Link>}>
        <Link className="tpill" href="/app/clients" style={{ textDecoration: "none" }}><IconArrowLeft className="ti" size={16} aria-hidden />Clients</Link>
      </Topbar>
      <Page>
        <header className="dash-head client-head rise">
          <span className="avatar avatar--lg">{client.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
          <div className="client-head__text">
            <h1 className="t-title" style={{ margin: 0 }}>{client.name}</h1>
            <p>Client since {fmtStampDay(client.createdAt)}</p>
          </div>
          <div className="client-head__actions">
            {client.email && <a className="btn btn--outline btn--sm" href={`mailto:${client.email}`}><IconMail className="ti" size={14} aria-hidden />{client.email}</a>}
            {client.phone && <a className="btn btn--outline btn--sm" href={`tel:${client.phone.replace(/[^\d+]/g, "")}`}><IconPhone className="ti" size={14} aria-hidden />{client.phone}</a>}
            <ClientActions client={{ id: client.id, name: client.name, email: client.email, phone: client.phone, jobs: jobs.length + archived.length, since: "" }} />
          </div>
        </header>

        <div className="kpis">
          <div className="card kpi" style={{ "--i": 0 } as React.CSSProperties}><span>{jobs.some((j) => j.taxed) ? "Agreed, with tax" : "Agreed"}</span><b className="num">{cents(agreed)}</b></div>
          <div className="card kpi" style={{ "--i": 1 } as React.CSSProperties}><span>Paid</span><b className="num">{cents(paid)}</b></div>
          <div className="card kpi" style={{ "--i": 2 } as React.CSSProperties}><span>Still to collect</span><b className="num">{cents(Math.max(0, agreed - paid))}</b></div>
          <div className="card kpi" style={{ "--i": 3 } as React.CSSProperties}><span>Waiting on {first}</span><b className="num">{waiting}</b></div>
        </div>

        <div className="client__grid project-grid">
          <section className="card card--stack rise">
            <div className="panel__head" style={{ paddingBottom: 8 }}><h3>Jobs</h3><span className="badge">{jobs.length}</span></div>
            {jobs.length === 0 && <div className="panel__body t-label muted">No jobs yet. Start one and it shows up here.</div>}
            {jobs.map(({ job: j, agreed: total }) => {
              const late = j.project.status === "active" ? worstLate(j.phases, today) : undefined;
              return (
                <div key={j.project.id} className="list-row client-job">
                  <span className="project__icon project__icon--mono" data-color={j.project.color ?? undefined}><StoredIcon name={j.project.icon} /></span>
                  <Link href={`/app/projects/${j.project.id}`} className="client-job__main">
                    <span className="truncate">{j.project.name}</span>
                    <span className="t-caption muted truncate">
                      {late ? `${late.name} is ${daysLate(late, today)} days late` : j.current ? `${j.current.name} · ${j.progress}%` : j.project.startsOn ? `${fmtDay(j.project.startsOn)} – ${fmtDay(j.project.finishesOn)}` : (j.project.address ?? "No dates yet")}
                    </span>
                  </Link>
                  {j.quote && j.quote.status !== "approved" ? <QuoteBadge status={j.quote.status} /> : <JobBadge waiting={j.waitingOnClient} status={j.project.status} late={!!late} />}
                  <span className="num client-job__total">{cents(total || (j.quote?.total ?? 0))}</span>
                  <CopyLink token={j.project.clientLinkToken} className="btn btn--outline btn--sm" label="Link" toastText={`Link copied. Send it to ${first}`} />
                </div>
              );
            })}
            {archived.map((p) => (
              <div key={p.id} className="list-row client-job">
                <span className="project__icon project__icon--mono" data-color={p.color ?? undefined}><StoredIcon name={p.icon} /></span>
                <Link href={`/app/projects/${p.id}`} className="client-job__main"><span className="truncate muted">{p.name}</span></Link>
                <JobBadge waiting={0} status="archived" />
              </div>
            ))}
          </section>

          <section className="card card--stack rise">
            <div className="panel__head" style={{ paddingBottom: 8 }}><h3>History with {first}</h3></div>
            {history.length === 0 ? (
              <div className="panel__body t-label muted">Quotes, changes and payments show up here.</div>
            ) : (
              history.map((h) => (
                <Link key={h.key} href={`/app/projects/${h.job}`} className="feed">
                  <div className="feed__text">
                    <div className="truncate"><b>{h.text}</b></div>
                    <div className="t-caption muted truncate">{name(h.job)} · {fmtStamp(h.at)}</div>
                  </div>
                  <span className="num">{cents(h.amount)}</span>
                </Link>
              ))
            )}
          </section>
        </div>
      </Page>
    </>
  );
}
