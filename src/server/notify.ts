import "server-only";
import { revalidatePath } from "next/cache";
import { and, desc, eq, gt, isNull } from "drizzle-orm";
import { getDb, schema } from "@/db";

const BURST_MS = 15 * 60 * 1000;

type Project = { id: string; organizationId: string };

/** Adds an item to the contractor's bell. Never throws: a missed notification shouldn't fail the client's action. */
export async function notify(project: Project, kind: string, title: string, tab?: string, burstTitle?: (count: number) => string) {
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
        return;
      }
    }
    await db.insert(schema.notifications).values({
      organizationId: project.organizationId,
      projectId: project.id,
      kind,
      title,
      href: `/app/projects/${project.id}${tab ? `?tab=${tab}` : ""}`,
    });
    revalidatePath("/app", "layout");
  } catch (error) {
    console.error("[notify] failed", error);
  }
}
