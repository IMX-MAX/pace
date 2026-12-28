import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

export const orgTag = (orgId: string) => `org:${orgId}`;

/**
 * Drops everything kept for a company and tells its open pages, and its clients' links, to look again.
 * It takes effect once the action finishes, so calling it before the change is saved is fine.
 */
export const bumpOrg = (orgId: string) => revalidateTag(orgTag(orgId), { expire: 0 });

/** Both sides read the same record, so every write refreshes the back office and the client link. */
export function refreshRecord(clientLinkToken?: string) {
  revalidatePath("/app", "layout");
  if (clientLinkToken) revalidatePath(`/p/${clientLinkToken}`);
}
