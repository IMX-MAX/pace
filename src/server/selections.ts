import "server-only";
import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

/** When the change a pick created is declined or withdrawn, the pick is open again. */
export async function reopenSelection(changeOrderId: string) {
  await getDb().update(schema.selections).set({ chosenOptionId: null, decidedAt: null, changeOrderId: null }).where(eq(schema.selections.changeOrderId, changeOrderId));
}
