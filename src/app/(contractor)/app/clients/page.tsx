import { IconUsers } from "@/lib/icons";
import type { Metadata } from "next";
import { ClientList } from "@/components/app/client-list";
import { Page, Topbar } from "@/components/app/topbar";
import { fmtStampDay } from "@/lib/dates";
import { loadClients } from "@/server/queries/clients";
import { loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Clients", robots: { index: false } };

export default async function ClientsPage() {
  const { org } = await requireMember();
  const [clients, jobs] = await Promise.all([loadClients(org.id), loadOrg(org.id)]);
  const theirs = (id: string) => jobs.filter((j) => j.project.clientId === id && j.project.status !== "complete");
  return (
    <>
      <Topbar><span className="tpill"><IconUsers className="ti" size={16} aria-hidden />Clients</span></Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Clients</h1><p>Open a client to see their jobs, money and history. They never need an account.</p></div></header>
        <ClientList clients={[...clients].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()).map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, since: fmtStampDay(c.createdAt), jobs: Number(c.jobs), waiting: theirs(c.id).reduce((a, j) => a + j.waitingOnClient, 0), openCents: theirs(c.id).reduce((a, j) => a + (j.quote?.total ?? 0), 0) }))} />
      </Page>
    </>
  );
}
