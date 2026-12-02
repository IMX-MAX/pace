import { IconPlus, IconUsers } from "@tabler/icons-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtStampDay } from "@/lib/dates";
import { loadClients } from "@/server/queries/clients";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Clients", robots: { index: false } };

export default async function ClientsPage() {
  const { org } = await requireMember();
  const clients = await loadClients(org.id);
  return (
    <>
      <Topbar><span className="tpill"><IconUsers className="ti" size={16} aria-hidden />Clients</span></Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Clients</h1><p>They never need an account. Each job gets its own private link.</p></div></header>
        <section className="card card--stack">
          {clients.length === 0 && <div className="empty"><p>Clients are added when you create a job.</p></div>}
          {clients.map((c) => (
            <div key={c.id} className="list-row" style={{ gridTemplateColumns: "32px minmax(0,1fr) auto auto" }}>
              <span className="avatar">{c.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
              <div style={{ minWidth: 0 }}>
                <div className="truncate" style={{ fontWeight: 500 }}>{c.name}</div>
                <div className="t-caption muted truncate">{[c.email, c.phone, `since ${fmtStampDay(c.createdAt)}`].filter(Boolean).join(" · ")}</div>
              </div>
              <span className="badge badge--outline">{c.jobs} job{c.jobs === 1 ? "" : "s"}</span>
              <Link className="btn btn--outline btn--sm" href={`/app/projects/new?client=${c.id}`}><IconPlus className="ti" size={14} aria-hidden />New job</Link>
            </div>
          ))}
        </section>
      </Page>
    </>
  );
}
