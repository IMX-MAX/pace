import { date, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { changeOrders } from "./changes";
import { projects } from "./projects";
import { quoteSections } from "./quotes";

export const costKind = pgEnum("cost_kind", ["materials", "labour", "subcontractor", "permit", "other"]);
export const invoiceStatus = pgEnum("invoice_status", ["draft", "sent", "paid"]);

/** Private job costs and receipts. Contractor-only. */
export const jobCosts = pgTable(
  "job_costs",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    kind: costKind("kind").notNull(),
    vendor: text("vendor"),
    amountCents: integer("amount_cents").notNull(),
    incurredOn: date("incurred_on"),
    receiptKey: text("receipt_key"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("job_costs_project_idx").on(t.projectId)],
);

export const invoices = pgTable("invoices", {
  id: id(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  number: text("number").notNull().unique(),
  status: invoiceStatus("status").notNull().default("draft"),
  issuedOn: date("issued_on"),
  createdAt: createdAt(),
});

/** Each line traces to a quote section or an approved change order. */
export const invoiceLines = pgTable(
  "invoice_lines",
  {
    id: id(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    description: text("description").notNull(),
    amountCents: integer("amount_cents").notNull(),
    quoteSectionId: uuid("quote_section_id").references(() => quoteSections.id, { onDelete: "set null" }),
    changeOrderId: uuid("change_order_id").references(() => changeOrders.id, { onDelete: "set null" }),
  },
  (t) => [index("invoice_lines_invoice_idx").on(t.invoiceId, t.position)],
);

export const payments = pgTable("payments", {
  id: id(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  invoiceId: uuid("invoice_id").references(() => invoices.id, { onDelete: "set null" }),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  receivedOn: date("received_on").notNull(),
  createdAt: createdAt(),
});
