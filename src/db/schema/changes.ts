import { index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { projects } from "./projects";

export const changeStatus = pgEnum("change_status", ["pending", "approved", "declined", "withdrawn"]);

/** CO-1, CO-2… The agreed total is the approved quote plus every approved change. */
export const changeOrders = pgTable(
  "change_orders",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    icon: text("icon"),
    description: text("description"),
    amountCents: integer("amount_cents").notNull(),
    scheduleDays: integer("schedule_days").notNull().default(0),
    status: changeStatus("status").notNull().default("pending"),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("change_orders_project_number_idx").on(t.projectId, t.number),
    index("change_orders_project_status_idx").on(t.projectId, t.status),
  ],
);
