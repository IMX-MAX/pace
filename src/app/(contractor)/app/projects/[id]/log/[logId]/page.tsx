import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageLead } from "@/components/app/job/job-hero";
import { LogForm } from "@/components/app/job/log-form";
import { Page, Topbar } from "@/components/app/topbar";
import { dayInZone, todayString } from "@/lib/dates";
import { IconArrowLeft } from "@/lib/icons";
import { loadTaggable } from "@/server/comments";
import { loadLogs, loadPrivateRecord, loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { readPrefs } from "@/content/preferences";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Daily log", robots: { index: false } };

/** Writing up a day on site. `new` starts one; anything else is the id of a day already logged. */
export default async function LogPage({ params }: { params: Promise<{ id: string; logId: string }> }) {
  const [{ id, logId }, { org, member }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  const [r, logs, people, { drawings }] = await Promise.all([loadSharedRecord(id), loadLogs(id, { sharedOnly: false }), loadTaggable(org.id), loadPrivateRecord(id)]);
  const log = logs.find((l) => l.id === logId);
  if (!r || (!log && logId !== "new")) notFound();

  return (
    <>
      <Topbar>
        <Link className="tpill" href={`/app/projects/${id}?tab=log`}><IconArrowLeft className="ti" size={14} aria-hidden />{r.project.name}</Link>
      </Topbar>
      <Page lead={<PageLead scene="site" title={log ? "Edit this day" : "Log a day"} sub={[r.client?.name, r.project.address].filter(Boolean).join(" · ")} info="Who was there, what got done and what got in the way. If anyone asks later, it's written down." />}>
        <LogForm
          projectId={id}
          first={r.client?.name.split(" ")[0] ?? "your client"}
          today={todayString()}
          log={log}
          people={people.filter((p) => p.id !== member.id)}
          logged={logs.filter((l) => l.id !== log?.id).map((l) => ({ id: l.id, day: l.day }))}
          photos={(readPrefs(org.prefs).photos ? r.photos : []).map((x) => ({ id: x.id, caption: x.caption, marks: drawings.get(x.id)?.marks ?? null, day: dayInZone(x.takenAt ?? x.createdAt) }))}
        />
      </Page>
    </>
  );
}
