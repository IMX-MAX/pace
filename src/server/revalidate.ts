import "server-only";
import { revalidatePath } from "next/cache";

/** Both sides read the same record, so every write refreshes the back office and the client link. */
export function refreshRecord(clientLinkToken?: string) {
  revalidatePath("/app", "layout");
  if (clientLinkToken) revalidatePath(`/p/${clientLinkToken}`);
}
