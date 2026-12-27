import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { orgTag } from "../revalidate";

/**
 * A stamp that lasts until something in the company is saved (see bumpOrg in revalidate.ts).
 * Open pages ask for it every few seconds, and answering never touches the database.
 */
export async function cachedVersion(orgId: string): Promise<string> {
  "use cache: remote";
  cacheTag(orgTag(orgId));
  cacheLife("max");
  return Date.now().toString(36);
}
