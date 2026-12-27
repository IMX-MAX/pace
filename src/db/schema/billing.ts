import { customType, date, index, integer, jsonb, numeric, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { changeOrders } from "./changes";
import { projects } from "./projects";
import { timeEntries } from "./time";
import { paymentMilestones, quoteSections } from "./quotes";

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
    /** Set when this cost was entered as a full receipt; the receipt holds the line items. */
    receiptId: uuid("receipt_id").references(() => receipts.id, { onDelete: "cascade" }),
    /** Set when this cost comes from clocked hours. It follows the entry: edit or delete the hours, not this. */
    timeEntryId: uuid("time_entry_id").unique().references(() => timeEntries.id, { onDelete: "cascade" }),
    /** The quote section this was spent on, so it counts against that section's budget. */
    sectionId: uuid("section_id").references(() => quoteSections.id, { onDelete: "set null" }),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("job_costs_project_idx").on(t.projectId)],
);

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

/** A whole receipt: vendor, date, items, tax and total, plus the scanned image. Contractor-only. */
export const receipts = pgTable(
  "receipts",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    kind: costKind("kind").notNull().default("materials"),
    vendor: text("vendor"),
    purchasedOn: date("purchased_on"),
    subtotalCents: integer("subtotal_cents").notNull().default(0),
    taxCents: integer("tax_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    note: text("note"),
    imageData: bytea("image_data"),
    imageType: text("image_type"),
    /** Raw OCR output kept for reference when a receipt was scanned. */
    ocr: jsonb("ocr"),
    createdAt: createdAt(),
  },
  (t) => [index("receipts_project_idx").on(t.projectId)],
);

export const receiptItems = pgTable(
  "receipt_items",
  {
    id: id(),
    receiptId: uuid("receipt_id")
      .notNull()
      .references(() => receipts.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull().default("1"),
    unitPriceCents: integer("unit_price_cents").notNull(),
    totalCents: integer("total_cents").notNull(),
  },
  (t) => [index("receipt_items_receipt_idx").on(t.receiptId, t.position)],
);

/** One final bill per project. Its lines are a snapshot taken when the bill is drawn up. */
export const invoices = pgTable(
  "invoices",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    number: text("number").notNull(),
    status: invoiceStatus("status").notNull().default("draft"),
    taxRateBps: integer("tax_rate_bps").notNull().default(1300),
    issuedOn: date("issued_on"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("invoices_project_idx").on(t.projectId)],
);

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

export const progressStatus = pgEnum("progress_status", ["sent", "paid", "rolled"]);

/** Invoices sent before the final bill: a payment milestone from the quote, or an amount the contractor sets.
    Amounts include tax, like the milestones. "rolled" means it was unpaid when the final bill went out and is part of that balance now. */
export const progressInvoices = pgTable(
  "progress_invoices",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id").references(() => paymentMilestones.id, { onDelete: "set null" }),
    number: text("number").notNull(),
    label: text("label").notNull(),
    amountCents: integer("amount_cents").notNull(),
    status: progressStatus("status").notNull().default("sent"),
    dueOn: date("due_on"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("progress_invoices_project_idx").on(t.projectId), uniqueIndex("progress_invoices_milestone_idx").on(t.milestoneId)],
);

/** What the contractor plans to spend on a quote section. Contractor-only: never load this for the client link. */
export const sectionBudgets = pgTable(
  "section_budgets",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    sectionId: uuid("section_id")
      .notNull()
      .references(() => quoteSections.id, { onDelete: "cascade" }),
    amountCents: integer("amount_cents").notNull(),
  },
  (t) => [uniqueIndex("section_budgets_section_idx").on(t.sectionId), index("section_budgets_project_idx").on(t.projectId)],
);

export const payments = pgTable("payments", {
  id: id(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  invoiceId: uuid("invoice_id").references(() => invoices.id, { onDelete: "set null" }),
  progressInvoiceId: uuid("progress_invoice_id").references(() => progressInvoices.id, { onDelete: "set null" }),
  label: text("label").notNull(),
  amountCents: integer("amount_cents").notNull(),
  receivedOn: date("received_on").notNull(),
  createdAt: createdAt(),
});
