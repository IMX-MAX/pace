import type { Metadata } from "next";
import { ScheduleWorkspace } from "@/components/schedule/schedule-workspace";
import { readPrefs } from "@/content/preferences";
import { loadOrg } from "@/server/queries/cached";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Schedule", robots: { index: false } };

export default async function SchedulePage() {
  const { org } = await requireMember();
  const jobs = (await loadOrg(org.id)).filter((j) => j.project.status === "active" || j.project.status === "quoting" || j.phases.some((p) => p.status !== "done"));
  return (
    <ScheduleWorkspace
      shadeWeekends={!readPrefs(org.prefs).weekends}
      projects={jobs.map((j) => {
        const blocked = new Map(j.openDecisions.filter((d) => d.blocksPhaseId).map((d) => [d.blocksPhaseId!, d.title]));
        return { id: j.project.id, name: j.project.name, live: j.project.status === "active", phases: j.phases.map((p) => ({ id: p.id, name: p.name, startsOn: p.startsOn, endsOn: p.endsOn, status: p.status, waiting: blocked.get(p.id) })) };
      })}
    />
  );
}
