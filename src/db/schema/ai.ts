import { index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { organizations } from "./organizations";

/** One row per use of the AI, so a workspace can see and stay inside its monthly allowance. */
export const aiUsage = pgTable(
  "ai_usage",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: ["assistant", "voice", "receipt", "art"] }).notNull(),
    units: integer("units").notNull().default(1),
    createdAt: createdAt(),
  },
  (t) => [index("ai_usage_org_idx").on(t.organizationId, t.createdAt)],
);
