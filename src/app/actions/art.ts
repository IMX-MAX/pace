"use server";

import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { composeArt } from "@/server/ai/art";
import { aiReady } from "@/server/ai/mistral";
import { checkAllowance } from "@/server/ai/usage";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { projectForAction } from "@/server/session";

/** Draws a job's banner and keeps it. The first drawing is quiet; a redraw says so. */
export async function drawJobArt(projectId: string, again = false): Promise<ActionResult> {
  return attempt(
    "drawJobArt",
    async () => {
      const { project, org } = await projectForAction(projectId);
      if (project.art && !again) return;
      if (!aiReady()) throw new UserError("Pace's AI isn't connected yet.");
      await checkAllowance(org.id);
      const art = await composeArt(project, again);
      if (!art) throw new UserError("Couldn't draw this one. Try again in a moment.");
      await getDb().update(schema.projects).set({ art }).where(eq(schema.projects.id, project.id));
      refreshRecord(project.clientLinkToken);
    },
    again ? "New banner drawn" : undefined,
  );
}
