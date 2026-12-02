import "server-only";
import { revalidatePath } from "next/cache";
import { getDb, schema } from "@/db";

type Project = { id: string; organizationId: string };

/** Adds an item to the contractor's bell. Never throws: a missed notification shouldn't fail the client's action. */
export async function notify(project: Project, kind: string, title: string, tab?: string) {
  try {
    await getDb().insert(schema.notifications).values({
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
