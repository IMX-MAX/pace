import { IconCircleCheckFilled, IconCircleDashed, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { dismissSetup } from "@/app/actions/onboarding";
import { getDb, schema } from "@/db";
import type { Job } from "@/server/queries/org";
import { ActionButton } from "./action-button";

type Org = { id: string; setupDismissedAt: Date | null };

/** Ticks itself off from real records, and disappears once everything is done or dismissed. */
export async function SetupChecklist({ org, jobs }: { org: Org; jobs: Job[] }) {
  if (org.setupDismissedAt) return null;
  const [{ photos }] = await getDb()
    .select({ photos: count() })
    .from(schema.photos)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.photos.projectId))
    .where(eq(schema.projects.organizationId, org.id));
  const first = jobs[0]?.project.id;
  const sent = jobs.find((j) => j.quote?.sentAt);
  const steps = [
    { done: true, label: "Set up your company", href: null },
    { done: jobs.length > 0, label: "Add your first job", href: "/app/projects/new" },
    { done: Boolean(sent), label: "Price and send a quote", href: first ? `/app/projects/${first}/quote` : null },
    { done: jobs.some((j) => j.quote?.viewedAt || j.quote?.status === "approved"), label: "Your client opens their link", href: first ? `/app/projects/${first}` : null },
    { done: jobs.some((j) => j.phases.length > 0), label: "Plan the schedule", href: first ? `/app/projects/${first}?tab=schedule` : null },
    { done: photos > 0, label: "Post a progress photo", href: first ? `/app/projects/${first}?tab=photos` : null },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const nextIdx = steps.findIndex((s) => !s.done);

  return (
    <section className="card setup rise" aria-label="Get set up">
      <div className="panel__head">
        <h3>Get set up</h3>
        <span className="t-caption muted num">{done} of {steps.length}</span>
        <span className="spacer" />
        <ActionButton run={dismissSetup} className="icon-btn" label="Hide setup checklist"><IconX className="ti" size={14} aria-hidden /></ActionButton>
      </div>
      <div className="setup__bar" aria-hidden><span style={{ width: `${(done / steps.length) * 100}%` }} /></div>
      <ol className="setup__list">
        {steps.map((s, i) => {
          const Icon = s.done ? IconCircleCheckFilled : IconCircleDashed;
          const body = (
            <>
              <Icon className="ti" size={16} aria-hidden />
              <span>{s.label}</span>
            </>
          );
          return (
            <li key={s.label} className="setup__item" data-done={s.done ? "" : undefined} data-next={i === nextIdx ? "" : undefined}>
              {s.href && !s.done ? <Link href={s.href}>{body}</Link> : <span>{body}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
