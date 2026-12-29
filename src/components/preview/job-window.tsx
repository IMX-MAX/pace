"use client";

import { type ReactNode, useState } from "react";
import { ChangeCard } from "@/components/app/change-card";
import { History } from "@/components/app/history";
import { JobHero } from "@/components/app/job/job-hero";
import { BudgetTable, InvoiceRows, LogEntry, NextSteps } from "@/components/app/job/money";
import { Ledger } from "@/components/app/ledger";
import { DitherScene } from "@/components/art/dither-scene";
import { PaceLogo } from "@/components/brand/pace-logo";
import { Segmented } from "@/components/ui/segmented";
import { PROJECT_TABS, type ProjectTab } from "@/content/project-tabs";
import { receipts, spent } from "@/content/sample-job";
import { addDays, daysBetween, fmtDay, fmtStampDay, toDay } from "@/lib/dates";
import {
  IconBell,
  IconCalendarFilled,
  IconCheck,
  IconChevronDown,
  IconCircleDot,
  IconEdit,
  IconEye,
  IconFileDollarFilled,
  IconHomeFilled,
  IconLayoutDashboardFilled,
  IconLink,
  IconLockFilled,
  IconMenuDots,
  IconPlus,
  IconReceipt,
  IconSearch,
  IconSelector,
  IconSend,
  IconUsers,
} from "@/lib/icons";
import { cents } from "@/lib/money";
import { taxOn } from "@/server/totals";
import { approvedAt, base, budgetRows, changesFor, client, company, type Decision, files, HST, invoiceRows, logs, phases, progress, project, quoteTax, sections, today, totalsFor } from "./record";

/* The contractor's job page, drawn with the app's own components, classes and labels.
   When a screen in src/app/(inside)/(contractor) changes, these follow it or sit right beside it to be changed too. */

const NAV = [
  ["Dashboard", IconLayoutDashboardFilled],
  ["Quotes", IconFileDollarFilled],
  ["Schedule", IconCalendarFilled],
  ["Clients", IconUsers],
] as const;
const JOBS = [
  { label: "Okafor · Basement suite", waiting: false },
  { label: "Tremblay · Bathroom", waiting: true },
];

export function AppRail({ tab, waiting }: { tab: ProjectTab; waiting: boolean }) {
  return (
    <div className="sidebar" aria-hidden inert>
      <div className="sidebar__head">
        <span className="pace-lockup">
          <PaceLogo title="" />
        </span>
        <span className="spacer" />
        <span className="icon-btn bell__btn">
          <IconBell className="ti" size={16} />
        </span>
      </div>
      <span className="squish">
        <IconPlus className="ti" size={16} />
        New job
      </span>
      <span className="side-search">
        <IconSearch className="ti" size={15} />
        <span>Search</span>
        <span className="kbd">Ctrl K</span>
      </span>
      <div className="sidebar__scroll">
        {NAV.map(([label, Icon]) => (
          <span key={label} className="srow">
            <Icon className="ti" size={16} />
            <span className="srow__label">{label}</span>
          </span>
        ))}
        <div className="sgroup-label">Jobs</div>
        <span className="srow" aria-current="page">
          <span className="srow__icon">
            <IconHomeFilled className="ti" size={16} />
          </span>
          <span className="srow__label">
            {client.last} · {project.name}
          </span>
          {waiting && <span className="srow__dot srow__dot--wait" />}
        </span>
        <span className="branch">
          {PROJECT_TABS.map((t) => (
            <a key={t.value} aria-current={t.value === tab ? "true" : undefined}>
              {t.label}
            </a>
          ))}
        </span>
        {JOBS.map((j) => (
          <span key={j.label} className="srow">
            <span className="srow__icon">
              <IconHomeFilled className="ti" size={16} />
            </span>
            <span className="srow__label">{j.label}</span>
            {j.waiting && <span className="srow__dot srow__dot--wait" />}
          </span>
        ))}
      </div>
      <div className="sidebar__scene">
        <DitherScene scene="rooftops" />
      </div>
      <div className="sidebar__foot">
        <span className="side-user">
          <span className="avatar">SO</span>
          <span className="side-user__text">
            <b className="truncate">{company.contractor}</b>
            <span className="truncate">{company.name}</span>
          </span>
          <IconSelector className="ti side-user__chev" size={14} />
        </span>
      </div>
    </div>
  );
}

type JobPageProps = {
  tab: ProjectTab;
  decision: Decision;
  onTab?: (tab: ProjectTab) => void;
  /** Panels that differ by page: the live message thread, for one. */
  thread?: ReactNode;
};

export function JobPage({ tab, decision, onTab = () => {}, thread }: JobPageProps) {
  const changes = changesFor(decision);
  const totals = totalsFor(changes);
  const { first } = client;
  const margin = totals.agreed - spent * 100;
  const kinds = [...new Set(["Materials", "Labour", "Subcontractors", "Other"] as const)].map((k) => ({
    label: k,
    amount: receipts.filter((r) => r.kind === k).reduce((a, r) => a + r.amount, 0) * 100,
  }));

  const tax = taxOn(totals.agreed, HST);
  const paid = invoiceRows.filter((r) => r.state === "paid").reduce((a, r) => a + r.amountCents, 0);
  const planned = budgetRows.reduce((a, r) => a + (r.budget ?? 0), 0);
  const assigned = budgetRows.reduce((a, r) => a + r.spent, 0);
  const only = (
    <span className="private-tag">
      <IconLockFilled className="ti" size={12} aria-hidden />
      Team only
    </span>
  );

  const panels: Record<ProjectTab, ReactNode> = {
    overview: (
      <div className="job-cols">
        <div className="job-col">
          <section className="card">
            <div className="panel__head">
              <h3>Next on this job</h3>
            </div>
            <NextSteps
              steps={totals.pending.map((c) => ({ id: c.id, who: first, tone: "wait" as const, title: `CO-${c.number} · ${c.title}`, detail: `${cents(c.amountCents, { sign: true })}, sent ${fmtStampDay(c.sentAt)}`, action: <span className="btn btn--outline btn--sm">Open</span> }))}
              empty={`Nothing is waiting on you or ${first}.`}
            />
          </section>
          <section className="card">
            <div className="panel__head">
              <h3>To do</h3>
              <span className="spacer" />
              {only}
            </div>
            <Ticks
              list={[
                { title: "Order the grout for the backsplash", who: "Sam", due: "Nov 30" },
                { title: "Confirm the handle positions", who: "Dee", due: "Nov 28" },
                { title: "Book the electrical inspection", who: "Sam", done: true },
              ]}
            />
          </section>
        </div>
        <div className="job-col">
          <section className="card">
            <div className="panel__head">
              <h3>Coming up</h3>
            </div>
            <ol className="soon">
              {phases
                .filter((p) => p.status !== "done")
                .map((p) => (
                  <li key={p.name} data-s={p.status}>
                    <span className="truncate">{p.name}</span>
                    <span className="t-caption muted">
                      {fmtDay(p.from)} – {fmtDay(p.to)}
                    </span>
                  </li>
                ))}
            </ol>
          </section>
          <section className="card">
            <div className="panel__head">
              <h3>Latest on site</h3>
            </div>
            <LogEntry log={logs[0]} />
          </section>
        </div>
      </div>
    ),
    money: (
      <div className="job-cols">
        <div className="job-col">
          <section className="card">
            <div className="panel__head">
              <h3>Invoices</h3>
            </div>
            <InvoiceRows rows={invoiceRows} />
          </section>
          <section className="card private-card">
            <div className="panel__head">
              <h3>Budget and actual</h3>
              <span className="spacer" />
              {only}
            </div>
            <BudgetTable rows={budgetRows} unassigned={spent * 100 - assigned} />
          </section>
        </div>
        <div className="job-col">
          <div className="card">
            <div className="panel__head">
              <h3>Agreed total</h3>
              <span className="spacer" />
              <span className="t-caption muted">{first} sees this</span>
            </div>
            <Ledger totals={totals} approvedAt={approvedAt} taxRateBps={HST} />
          </div>
          <div className="card card--stack private-card">
            <div className="panel__head" style={{ paddingBottom: 12 }}>
              <h3>Job costs</h3>
            </div>
                <div className="ledger">
                  {kinds.map((k) => (
                    <div key={k.label} className="ledger__row">
                      <span>{k.label}</span>
                      <b>{cents(k.amount)}</b>
                    </div>
                  ))}
                  <div className="ledger__total">
                    <span className="t-ui">Spent to date</span>
                    <span className="t-heading num" style={{ marginLeft: "auto" }}>
                      {cents(spent * 100)}
                    </span>
                  </div>
                  <div className="ledger__row">
                    <span className="muted">Projected margin</span>
                    <b className="delta delta--up">
                      {cents(margin)} · {Math.round((margin / totals.agreed) * 100)}%
                    </b>
                  </div>
                </div>
            <div className="panel__body">
              <div className="stack" style={{ gap: 2, margin: "0 -8px" }}>
                    {receipts.map((r) => (
                      <div key={r.vendor} className="srow">
                        <IconReceipt className="ti" size={16} aria-hidden />
                        <span className="srow__label">{r.vendor}</span>
                        <span className="srow__meta">
                          {r.date} · {cents(r.amount * 100, { exact: true })}
                        </span>
                      </div>
                    ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    log: (
      <section className="card">
        <div className="panel__head">
          <h3>Daily log</h3>
        </div>
        <div className="logs">
          {logs.map((l) => (
            <LogEntry key={l.id} log={l} />
          ))}
        </div>
      </section>
    ),
    files: (
      <section className="card">
        <div className="panel__head">
          <h3>Files</h3>
          <span className="spacer" />
          <span className="t-caption muted">Contracts, drawings, permits and warranties</span>
        </div>
        <div className="panel__body">
          <ul className="files">
            {files.map((f) => (
              <li key={f.name}>
                <span className="files__ext" aria-hidden>
                  pdf
                </span>
                <a>
                  <b className="truncate">{f.name}</b>
                  <span className="t-caption muted truncate">{f.meta}</span>
                </a>
                {f.shared && <span className="badge badge--outline">Client can see</span>}
              </li>
            ))}
          </ul>
        </div>
      </section>
    ),
    quote: (
      <section className="card card--stack">
        <div className="panel__head" style={{ paddingBottom: 12 }}>
          <h3>Quote</h3>
          <span className="spacer" />
          <span className="badge badge--good">Approved</span>
          <span className="t-caption muted">
            Approved by {first} {fmtStampDay(approvedAt)}
          </span>
        </div>
        {sections.map((s) => (
          <div key={s.name}>
            <div className="qsec__head">
              <span className="t-ui">{s.name}</span>
              <span className="spacer" />
              <span className="num t-ui">{cents(s.total)}</span>
            </div>
            {s.items.map((i) => (
              <div key={i.name} className="qline">
                <span>{i.name}</span>
                <span className="muted">
                  {i.qty} {i.unit}
                </span>
                <span className="muted">{cents(i.unitPriceCents)}</span>
                <span>{cents(i.unitPriceCents * i.qty)}</span>
              </div>
            ))}
          </div>
        ))}
        <div className="qline" style={{ padding: "12px 16px" }}>
          <span className="t-ui">Quote total</span>
          <span className="muted">HST {cents(quoteTax)}</span>
          <span />
          <span className="t-ui">{cents(base + quoteTax)}</span>
        </div>
      </section>
    ),
    schedule: (
      <section className="card">
        <div className="panel__head" style={{ paddingBottom: 12 }}>
          <h3>Schedule</h3>
        </div>
        <Board />
      </section>
    ),
    photos: <Photos />,
    changes: (
      <div className="stack" style={{ gap: 12 }}>
        {totals.pending.map((c) => (
          <ChangeCard
            key={c.id}
            change={c}
            agreed={totals.agreed}
            actions={
              <>
                <span className="btn btn--ghost btn--sm">Withdraw</span>
                <span className="btn btn--ghost btn--sm">Nudge {first}</span>
              </>
            }
          />
        ))}
        {!totals.pending.length && <div className="card card__pad t-label muted">No changes waiting on {first}.</div>}
        <div className="card">
          <div className="panel__head" style={{ paddingBottom: 4 }}>
            <h3>Change history</h3>
          </div>
          <History changes={changes} />
        </div>
      </div>
    ),
    messages: (
      <section className="card thread-card">
        <div className="panel__head thread-card__head">
          <h3>Messages with {first}</h3>
          <span className="t-caption muted">{first} sees this thread on their client link</span>
        </div>
        {thread}
      </section>
    ),
  };

  return (
    <div className="main">
      <div className="topbar" aria-hidden>
        <span className="tpill">
          <IconHomeFilled className="ti" size={16} />
          {client.last}
        </span>
        <span className="spacer" />
        {(
          [
            ["Final bill", IconReceipt],
            ["Preview", IconEye],
            ["Copy client link", IconLink],
            ["Send a change", IconSend],
          ] as const
        ).map(([label, Icon]) => (
          <span key={label} className="tpill">
            <Icon className="ti" size={16} />
            {label}
          </span>
        ))}
      </div>
      <div className="main__scroll">
        <JobHero
          scene="site"
          icon={
            <span className="project__icon project__icon--mono">
              <IconHomeFilled className="ti" size={18} aria-hidden />
            </span>
          }
          title={<div className="job-hero__title">{project.name}</div>}
          sub={`${client.name} · ${project.address}`}
          tools={
            <>
              <span className="status-pill" data-status="active">
                <IconCircleDot className="ti" size={14} aria-hidden />
                In progress
                <IconChevronDown className="ti" size={12} aria-hidden />
              </span>
              <span className="btn btn--outline btn--sm" aria-hidden>
                <IconEdit className="ti" size={14} />
                Edit details
              </span>
              <span className="icon-btn" aria-hidden>
                <IconMenuDots className="ti" size={16} />
              </span>
            </>
          }
          badges={totals.pending.length > 0 && <span className="badge badge--wait">1 waiting on {first}</span>}
          facts={[
            { label: "Agreed total", value: cents(totals.agreed), note: `${cents(totals.extras, { sign: true })} from ${totals.approved.length} changes` },
            { label: "Paid", value: cents(paid), note: `of ${cents(totals.agreed + tax)} with tax`, bar: (paid / (totals.agreed + tax)) * 100 },
            { label: "Spent", lock: <IconLockFilled size={11} aria-hidden />, value: cents(spent * 100), note: `of ${cents(planned)} budget`, bar: ((spent * 100) / planned) * 100 },
            { label: "Progress", value: `${progress}%`, note: "Cabinets", bar: progress },
            { label: "Finish", value: fmtDay(project.finishesOn), note: `started ${fmtDay(project.startsOn)}` },
          ]}
        />
        <div className="page">
          <div className="job-body">
            <div className="jobtabs">
              <Segmented options={PROJECT_TABS} value={tab} onChange={onTab} label="Project sections" />
            </div>
            <div key={tab} className="tabs-panel">
              {panels[tab]}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Ticks work here too, but only on this page. */
function Ticks({ list }: { list: { title: string; who: string; due?: string; done?: boolean }[] }) {
  const [done, setDone] = useState(() => list.map((t) => Boolean(t.done)));
  return (
    <div className="ticks">
      <ul>
        {list.map((t, i) => (
          <li key={t.title} className="tick" data-done={done[i] ? "" : undefined}>
            <button type="button" role="checkbox" aria-checked={done[i]} aria-label={t.title} className="tick__box" onClick={() => setDone((d) => d.map((x, n) => (n === i ? !x : x)))}>
              <IconCheck size={13} stroke={2.6} aria-hidden />
            </button>
            <span className="tick__title">{t.title}</span>
            <span className="tick__who">{t.who}</span>
            {t.due && <span className="tick__due">{t.due}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

const DAY = 34;
const FIRST = "2026-11-16";

/* The schedule board, opened on the sample job's present week. */
function Board() {
  const days = Array.from({ length: 35 }, (_, i) => addDays(FIRST, i));
  const months = [...new Set(days.map((d) => fmtDay(d).split(" ")[0]))].map((label) => ({ label, days: days.filter((d) => fmtDay(d).startsWith(label)).length }));
  const col = (d: string) => daysBetween(FIRST, d);
  return (
    <div className="sb" style={{ "--dw": `${DAY}px` } as React.CSSProperties}>
      <div className="sb__grid" style={{ borderTop: "1px solid var(--border)" }}>
        <div className="sb__labels">
          <div className="sb__corner" />
          {phases.map((p) => (
            <div key={p.name} className="sb__label" data-s={p.status}>
              <span className="sb__dot" />
              <span className="sb__label-text">
                <span className="sb__name truncate">{p.name}</span>
                <span className="sb__dates truncate">
                  {fmtDay(p.from)} – {fmtDay(p.to)}
                </span>
              </span>
            </div>
          ))}
        </div>
        <div className="sb__scroll" tabIndex={0} role="group" aria-label="Schedule by day">
          <div className="sb__canvas" style={{ width: days.length * DAY }}>
            <div className="sb__head">
              <div className="sb__months">
                {months.map((m) => (
                  <div key={m.label} className="sb__month-cell" style={{ width: m.days * DAY }}>
                    <span>{m.label}</span>
                  </div>
                ))}
              </div>
              <div className="sb__days">
                {days.map((d) => (
                  <div key={d} className="sb__day" data-weekend={toDay(d).getUTCDay() % 6 === 0 ? "" : undefined} data-today={d === today ? "" : undefined}>
                    <span className="sb__num">{toDay(d).getUTCDate()}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sb__body" style={{ backgroundSize: `${DAY * 7}px 100%` }}>
              <span className="sb__today" style={{ left: col(today) * DAY + DAY / 2 }} />
              {phases.map((p) => (
                <div key={p.name} className="sb__lane">
                  {col(p.to) >= 0 && (
                    <span className="sb-bar" data-s={p.status} style={{ left: col(p.from) * DAY, width: (daysBetween(p.from, p.to) + 1) * DAY - 4 }}>
                      <span className="sb-bar__text">{p.name}</span>
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* Six crops of the brand kit's house drawing stand in for site photos. */
const PHOTOS = [
  { day: "Nov 18", title: "Uppers level and fixed", pos: "17% 62%" },
  { day: "Nov 18", title: "Lowers along the window wall", pos: "62% 66%" },
  { day: "Nov 18", title: "Pantry door, kept", pos: "78% 40%" },
  { day: "Nov 18", title: "Hood vent through the roof", pos: "34% 18%" },
  { day: "Nov 18", title: "Handle positions, marked", pos: "44% 88%" },
  { day: "Nov 18", title: "Back corner, sealed", pos: "88% 52%" },
];

export function Photos() {
  return (
    <section className="card">
      <div className="panel__head">
        <h3>Photos</h3>
        <span className="spacer" />
        <span className="t-caption muted">Shared with {client.first}</span>
      </div>
      <div className="panel__body">
        <div className="pgrid">
          <section className="pgrid__day">
            <h4 className="pgrid__label">
              Nov 18<span>{PHOTOS.length} photos</span>
            </h4>
            <div className="pgrid__tiles">
              {PHOTOS.map((p) => (
                <div key={p.title} className="ptile-wrap">
                  <span className="ptile" role="img" aria-label={p.title}>
                    <span className="real__photo" style={{ backgroundPosition: p.pos }} />
                    <span className="ptile__shade" />
                    <span className="ptile__phase">Cabinets</span>
                    <span className="ptile__cap truncate">{p.title}</span>
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </section>
  );
}
