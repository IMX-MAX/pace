import { IconUsers } from "@/lib/icons";
import type { Metadata } from "next";
import { ClientList } from "@/components/app/client-list";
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
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Clients</h1><p>They never need an account. Each job gets its own private link. Right-click a client for more, or drag to select several.</p></div></header>
        <ClientList clients={clients.map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, since: fmtStampDay(c.createdAt), jobs: Number(c.jobs) }))} />
      </Page>
    </>
  );
}
