import "server-only";
import { revalidatePath } from "next/cache";
import { bumpOrg } from "./revalidate";
import { after } from "next/server";
import { and, desc, eq, gt, inArray, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { contractorAlertReady, sendContractorAlert } from "./email";

const BURST_MS = 15 * 60 * 1000;

type Project = { id: string; organizationId: string };

/** Adds an item to the contractor's bell and optionally emails owners/admins via Loops. Never throws: a missed notification shouldn't fail the client's action. */
export async function notify(project: Project, kind: string, title: string, tab?: string, burstTitle?: (count: number) => string, opts: { email?: boolean; detail?: string; answer?: string } = {}) {
  try {
    const n = schema.notifications;
    const db = getDb();
    if (kind === "message") {
      // A burst of client messages updates one unread item instead of pinging per message.
      const [recent] = await db
        .select({ id: n.id, count: n.count })
        .from(n)
        .where(and(eq(n.organizationId, project.organizationId), eq(n.projectId, project.id), eq(n.kind, kind), isNull(n.readAt), gt(n.createdAt, new Date(Date.now() - BURST_MS))))
        .orderBy(desc(n.createdAt))
        .limit(1);
      if (recent) {
        const count = recent.count + 1;
        await db.update(n).set({ count, title: burstTitle ? burstTitle(count) : title, createdAt: new Date() }).where(eq(n.id, recent.id));
        revalidatePath("/app", "layout");
        bumpOrg(project.organizationId);
        return;
      }
    }
    const href = `/app/projects/${project.id}${tab ? `?tab=${tab}` : ""}`;
    await db.insert(schema.notifications).values({
      organizationId: project.organizationId,
      projectId: project.id,
      kind,
      title,
      href,
    });
    if (opts.email && contractorAlertReady()) {
      after(async () => {
        try {
          const [[org], [proj], admins] = await Promise.all([
            db.select({ name: schema.organizations.name, email: schema.organizations.email }).from(schema.organizations).where(eq(schema.organizations.id, project.organizationId)).limit(1),
            db.select({ name: schema.projects.name }).from(schema.projects).where(eq(schema.projects.id, project.id)).limit(1),
            db
              .select({ name: schema.members.name, email: schema.members.email })
              .from(schema.members)
              .where(and(eq(schema.members.organizationId, project.organizationId), inArray(schema.members.role, ["owner", "admin"]))),
          ]);
          const seen = new Set<string>();
          const targets = (admins.length ? admins : org?.email ? [{ name: org.name, email: org.email }] : []).filter((t) => {
            const addr = t.email.trim().toLowerCase();
            if (!addr || seen.has(addr)) return false;
            seen.add(addr);
            return true;
          });
          await Promise.allSettled(
            targets.map((t) =>
              sendContractorAlert({
                to: t.email,
                contractorName: t.name,
                orgName: org?.name ?? "Your team",
                projectName: proj?.name ?? "a job",
                kind,
                title,
                detail: opts.detail,
                answer: opts.answer,
                href,
              }),
            ),
          );
        } catch (err) {
          console.error("[notify] email failed", err);
        }
      });
    }
    revalidatePath("/app", "layout");
    bumpOrg(project.organizationId);
  } catch (error) {
    console.error("[notify] failed", error);
  }
}

/** Tells particular people on the team, on their bell only, and by email when that's set up. Never throws. */
export async function notifyMembers(project: Project & { name: string }, memberIds: string[], alert: { kind: string; title: string; detail: string; href: string; orgName: string }) {
  try {
    const db = getDb();
    const m = schema.members;
    await db.insert(schema.notifications).values(memberIds.map((memberId) => ({ organizationId: project.organizationId, projectId: project.id, memberId, kind: alert.kind, title: alert.title, href: alert.href })));
    if (contractorAlertReady())
      after(async () => {
        const people = await db.select({ name: m.name, email: m.email }).from(m).where(and(eq(m.organizationId, project.organizationId), inArray(m.id, memberIds)));
        await Promise.allSettled(people.map((p) => sendContractorAlert({ to: p.email, contractorName: p.name, orgName: alert.orgName, projectName: project.name, kind: alert.kind, title: alert.title, detail: alert.detail, href: alert.href })));
      });
  } catch (error) {
    console.error("[notify] failed", error);
  }
}
