import { jobLabel, loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";
import { Sidebar } from "./sidebar";

export async function ContractorShell({ children }: { children: React.ReactNode }) {
  const { org, member } = await requireMember();
  const jobs = await loadOrg(org.id);
  return (
    <div className="app pace">
      <Sidebar
        orgName={org.name}
        userName={member.name}
        openQuotes={jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status)).length}
        jobs={jobs.filter((j) => j.project.status !== "complete").map((j) => ({ id: j.project.id, label: jobLabel(j), waiting: j.waitingOnClient > 0 }))}
      />
      <main className="main">{children}</main>
    </div>
  );
}
