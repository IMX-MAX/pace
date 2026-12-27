"use server";

import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { type Marks, readMarks } from "@/lib/marks";
import { text, uuid } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Photos are resized in the browser first; posting one publishes it on the client link. */
export async function postPhoto(_prev: ActionResult | null, form: FormData): Promise<ActionResult> {
  return attempt(
    "postPhoto",
    async () => {
      const { project } = await projectForAction(String(form.get("projectId") ?? ""));
      const file = form.get("photo");
      if (!(file instanceof File) || file.size === 0) throw new UserError("Pick a photo to post.");
      if (!TYPES.includes(file.type)) throw new UserError("Photos need to be JPEG, PNG or WebP.");
      if (file.size > MAX_BYTES) throw new UserError("That photo is over 3 MB, even after resizing. Try a smaller one.");
      const phaseId = uuid(form, "phaseId");
      if (phaseId) {
        const [phase] = await getDb().select({ id: schema.phases.id }).from(schema.phases).where(and(eq(schema.phases.id, phaseId), eq(schema.phases.projectId, project.id))).limit(1);
        if (!phase) throw new UserError("That phase isn't on this job anymore.");
      }
      const takenAt = new Date(file.lastModified || Date.now());
      await getDb().insert(schema.photos).values({
        projectId: project.id,
        phaseId,
        caption: text(form, "caption", { label: "the caption", max: 120 }),
        contentType: file.type,
        data: Buffer.from(await file.arrayBuffer()),
        takenAt: Number.isNaN(takenAt.getTime()) || takenAt > new Date() ? new Date() : takenAt,
      });
      refreshRecord(project.clientLinkToken);
    },
    "Photo posted to the client link",
  );
}

async function owned(photoId: string) {
  const { org } = await memberForAction();
  const [row] = /^[0-9a-f-]{36}$/i.test(photoId)
    ? await getDb()
        .select({ token: schema.projects.clientLinkToken })
        .from(schema.photos)
        .innerJoin(schema.projects, eq(schema.projects.id, schema.photos.projectId))
        .where(and(eq(schema.photos.id, photoId), eq(schema.projects.organizationId, org.id)))
        .limit(1)
    : [];
  if (!row) throw new UserError("That photo doesn't exist anymore.");
  return row;
}

/** Keeps what was drawn beside the photo. An empty drawing takes it off. The photo itself is never touched. */
export async function savePhotoMarks(photoId: string, drawing: Marks, shared: boolean): Promise<ActionResult> {
  const marks = readMarks(drawing);
  const empty = !marks?.items.length;
  return attempt(
    "savePhotoMarks",
    async () => {
      if (!marks) throw new UserError("We couldn't read that drawing. Try again with fewer lines.");
      const { token } = await owned(photoId);
      await getDb().update(schema.photos).set({ marks: empty ? null : marks, marksShared: !empty && Boolean(shared), markedAt: new Date() }).where(eq(schema.photos.id, photoId));
      refreshRecord(token);
    },
    empty ? "Drawing removed" : shared ? "Saved. Your client sees it too" : "Saved. Only your team sees it",
  );
}

export async function deletePhoto(photoId: string): Promise<ActionResult> {
  return attempt("deletePhoto", async () => {
    const { token } = await owned(photoId);
    await getDb().delete(schema.photos).where(eq(schema.photos.id, photoId));
    refreshRecord(token);
  });
}
