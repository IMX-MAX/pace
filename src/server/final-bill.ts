import "server-only";
import { and, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { UserError } from "./result";

/** Once the final bill is out the agreed total is settled, so nothing may move it. */
export async function finalBillIsOut(projectId: string) {
  const i = schema.invoices;
  const [row] = await getDb().select({ id: i.id }).from(i).where(and(eq(i.projectId, projectId), ne(i.status, "draft"))).limit(1);
  return Boolean(row);
}

export async function refuseAfterFinalBill(projectId: string, message = "The final bill is already out, so the total can't change anymore.") {
  if (await finalBillIsOut(projectId)) throw new UserError(message);
}
