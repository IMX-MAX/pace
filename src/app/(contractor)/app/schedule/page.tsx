import { AsciiArt } from "@/components/art/ascii-art";
import { IconCalendarFilled } from "@/lib/icons";
import type { Metadata } from "next";
import { ScheduleBoard } from "@/components/schedule/schedule-board";
import { Page, Topbar } from "@/components/app/topbar";
import { loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Schedule", robots: { index: false } };

export default async function SchedulePage() {
  const { org } = await requireMember();
  const jobs = (await loadOrg(org.id)).filter((j) => j.project.status === "active" || j.project.status === "quoting" || j.phases.some((p) => p.status !== "done"));

  return (
    <>
      <Topbar>
        <span className="tpill"><IconCalendarFilled className="ti" size={16} aria-hidden />Schedule</span>
      </Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Schedule</h1><p>Every open job, day by day. Drag on a row to add a phase, drag a bar to move it, and click it to change its status. Amber means a client decision is holding a phase.</p></div></header>
        <section className="card card--stack">
          {jobs.length === 0 ? (
            <div className="empty"><AsciiArt name="calendar" /><p>Start a job and its phases show up here.</p></div>
          ) : (
            <ScheduleBoard
              editable
              linkJobs
              projects={jobs.map((j) => {
                const blocked = new Map(j.openDecisions.filter((d) => d.blocksPhaseId).map((d) => [d.blocksPhaseId!, d.title]));
                return { id: j.project.id, name: j.project.name, phases: j.phases.map((p) => ({ id: p.id, name: p.name, startsOn: p.startsOn, endsOn: p.endsOn, status: p.status, waiting: blocked.get(p.id) })) };
              })}
            />
          )}
        </section>
      </Page>
    </>
  );
}
