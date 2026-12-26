"use server";

import { and, count, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { extOf, FILE_KINDS, FILE_TYPES, MAX_FILE_BYTES } from "@/content/worksite";
import { oneOf } from "@/server/form";
import { type ActionResult, attempt, UserError } from "@/server/result";
import { refreshRecord } from "@/server/revalidate";
import { memberForAction, projectForAction } from "@/server/session";

const MAX_FILES = 60;

/** New files start private. Sharing one is a separate, deliberate step. */
export async function addFile(form: FormData): Promise<ActionResult<{ id: string }>> {
  return attempt("addFile", async () => {
    const { project, member } = await projectForAction(String(form.get("projectId") ?? ""));
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) throw new UserError("Pick a file to add.");
    const type = FILE_TYPES[extOf(file.name)];
    if (!type) throw new UserError(`${file.name} can't go here. Use a PDF, an image, Word, Excel, CSV, text, DWG or DXF.`);
    if (file.size > MAX_FILE_BYTES) throw new UserError(`${file.name} is over 4 MB.`);
    const db = getDb();
    const [{ n }] = await db.select({ n: count() }).from(schema.projectFiles).where(eq(schema.projectFiles.projectId, project.id));
    if (Number(n) >= MAX_FILES) throw new UserError(`A job can hold ${MAX_FILES} files. Delete one you don't need first.`);
    const [row] = await db.insert(schema.projectFiles).values({
      projectId: project.id,
      uploadedBy: member.id,
      name: file.name.slice(-160),
      kind: oneOf(form, "kind", FILE_KINDS.map((k) => k.value), "a type"),
      contentType: type,
      sizeBytes: file.size,
      data: Buffer.from(await file.arrayBuffer()),
    }).returning({ id: schema.projectFiles.id });
    refreshRecord(project.clientLinkToken);
    return { id: row.id };
  });
}

async function owned(id: string) {
  const { org } = await memberForAction();
  const [row] = await getDb()
    .select({ token: schema.projects.clientLinkToken })
    .from(schema.projectFiles)
    .innerJoin(schema.projects, eq(schema.projects.id, schema.projectFiles.projectId))
    .where(and(eq(schema.projectFiles.id, id), eq(schema.projects.organizationId, org.id)))
    .limit(1);
  if (!row) throw new UserError("That file doesn't exist anymore.");
  return row.token;
}

export async function shareFile(id: string, shared: boolean): Promise<ActionResult> {
  return attempt(
    "shareFile",
    async () => {
      const token = await owned(id);
      await getDb().update(schema.projectFiles).set({ shared: Boolean(shared) }).where(eq(schema.projectFiles.id, id));
      refreshRecord(token);
    },
    shared ? "Your client can open this file" : "Hidden from your client",
  );
}

export async function deleteFile(id: string): Promise<ActionResult> {
  return attempt("deleteFile", async () => {
    const token = await owned(id);
    await getDb().delete(schema.projectFiles).where(eq(schema.projectFiles.id, id));
    refreshRecord(token);
  });
}
