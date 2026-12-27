import { index, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { SignedDocument } from "@/lib/signature";
import { changeOrders } from "./changes";
import { projects } from "./projects";
import { quotes } from "./quotes";
import { id } from "./_shared";

/** A client's signature on a quote or a change, with the exact document they signed. Rows are never edited, only voided. */
export const signatures = pgTable(
  "signatures",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "cascade" }),
    changeOrderId: uuid("change_order_id").references(() => changeOrders.id, { onDelete: "cascade" }),
    signerName: text("signer_name").notNull(),
    /** The drawn line as an SVG path in a 600 by 200 box. Null when they typed their name instead. */
    path: text("path"),
    document: jsonb("document").$type<SignedDocument>().notNull(),
    /** SHA-256 of `document`, so a copy can be checked against what was signed. */
    fingerprint: text("fingerprint").notNull(),
    signedAt: timestamp("signed_at", { withTimezone: true }).notNull().defaultNow(),
    /** Set when the contractor reopens an approved quote. */
    voidedAt: timestamp("voided_at", { withTimezone: true }),
  },
  (t) => [index("signatures_project_idx").on(t.projectId)],
);
