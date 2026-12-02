import { boolean, index, integer, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { projects } from "./projects";

export const quoteStatus = pgEnum("quote_status", ["draft", "sent", "viewed", "approved", "declined"]);

/** Money is stored as integer cents everywhere. */
export const quotes = pgTable(
  "quotes",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    status: quoteStatus("status").notNull().default("draft"),
    taxRateBps: integer("tax_rate_bps").notNull().default(1300),
    showUnitPrices: boolean("show_unit_prices").notNull().default(false),
    allowLinkApproval: boolean("allow_link_approval").notNull().default(true),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    viewedAt: timestamp("viewed_at", { withTimezone: true }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("quotes_project_number_idx").on(t.projectId, t.number)],
);

export const quoteSections = pgTable(
  "quote_sections",
  {
    id: id(),
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    title: text("title").notNull(),
    icon: text("icon"),
  },
  (t) => [index("quote_sections_quote_idx").on(t.quoteId, t.position)],
);

export const quoteLineItems = pgTable(
  "quote_line_items",
  {
    id: id(),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => quoteSections.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull().default("1"),
    unit: text("unit"),
    unitPriceCents: integer("unit_price_cents").notNull(),
  },
  (t) => [index("quote_line_items_section_idx").on(t.sectionId, t.position)],
);

/** Deposit, milestone and final payments promised by the quote. */
export const paymentMilestones = pgTable("payment_milestones", {
  id: id(),
  quoteId: uuid("quote_id")
    .notNull()
    .references(() => quotes.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
});
