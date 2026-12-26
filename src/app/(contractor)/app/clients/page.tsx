import type { Metadata } from "next";
import { ClientList } from "@/components/app/client-list";
import { dayInZone } from "@/lib/dates";
import { loadClients } from "@/server/queries/clients";
import { loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Clients", robots: { index: false } };

export default async function ClientsPage() {
  const { org } = await requireMember();
  const [clients, jobs] = await Promise.all([loadClients(org.id), loadOrg(org.id)]);
  return (
    <ClientList
      clients={clients.map((c) => {
        const all = jobs.filter((j) => j.project.clientId === c.id);
        const theirs = all.filter((j) => j.project.status !== "complete");
        return {
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone,
          since: dayInZone(c.createdAt),
          jobs: Number(c.jobs),
          work: all.map((j) => ({ id: j.project.id, name: j.project.name, status: j.project.status })),
          waiting: theirs.reduce((a, j) => a + j.waitingOnClient, 0),
          openCents: theirs.reduce((a, j) => a + (j.quote?.total ?? 0), 0),
        };
      })}
    />
  );
}
