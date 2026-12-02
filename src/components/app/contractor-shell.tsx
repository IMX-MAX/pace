import { loadNotifications } from "@/server/queries/messages";
import { jobLabel, loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";

export async function ContractorShell({ children }: { children: React.ReactNode }) {
  const { org, member } = await requireMember();
  const [jobs, bell] = await Promise.all([loadOrg(org.id), loadNotifications(org.id)]);
  return (
    <div className="app pace">
      <Sidebar
        orgName={org.name}
        logo={org.logoType ? `/api/logo/${org.id}?v=${org.updatedAt.getTime()}` : null}
        bell={bell}
        icons={Object.fromEntries(jobs.map((j) => [j.project.id, j.project.icon]))}
        userName={member.name}
        openQuotes={jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status)).length}
        jobs={jobs.filter((j) => j.project.status !== "complete").map((j) => ({ id: j.project.id, label: jobLabel(j), waiting: j.waitingOnClient > 0 }))}
      />
      <main className="main">{children}</main>
      <MobileNav bell={bell} />
    </div>
  );
}
