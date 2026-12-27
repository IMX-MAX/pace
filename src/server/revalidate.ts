import "server-only";
import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { after } from "next/server";
import { getDb, schema } from "@/db";
import { orgTag } from "./queries/live";
import { getMembership } from "./session";

/** Tells every open page in a workspace, and its clients' links, to look again. */
export const bumpOrg = (orgId: string) => revalidateTag(orgTag(orgId), { expire: 0 });

/** Both sides read the same record, so every write refreshes the back office and the client link. */
export function refreshRecord(clientLinkToken?: string) {
  revalidatePath("/app", "layout");
  if (clientLinkToken) revalidatePath(`/p/${clientLinkToken}`);
  after(async () => {
    try {
      const orgId = clientLinkToken
        ? (await getDb().select({ id: schema.projects.organizationId }).from(schema.projects).where(eq(schema.projects.clientLinkToken, clientLinkToken)).limit(1))[0]?.id
        : (await getMembership())?.org?.id;
      if (orgId) bumpOrg(orgId);
    } catch (error) {
      console.error("[live] bump failed", error);
    }
  });
}
