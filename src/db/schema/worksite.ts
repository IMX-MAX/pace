import { boolean, customType, date, index, integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { changeOrders } from "./changes";
import { members } from "./organizations";
import { projects } from "./projects";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

const project = () =>
  uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" });

/** One day on site. Private unless the contractor shares it. */
export const dailyLogs = pgTable(
  "daily_logs",
  {
    id: id(),
    projectId: project(),
    authorId: uuid("author_id").references(() => members.id, { onDelete: "set null" }),
    day: date("day").notNull(),
    crew: integer("crew").notNull().default(0),
    weather: text("weather"),
    work: text("work").notNull(),
    delays: text("delays"),
    shared: boolean("shared").notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("daily_logs_project_day_idx").on(t.projectId, t.day)],
);

/** To-dos and punch list items. Contractor-only. */
export const todos = pgTable(
  "todos",
  {
    id: id(),
    projectId: project(),
    title: text("title").notNull(),
    /** Punch list: what is left to fix before the job is handed over. */
    punch: boolean("punch").notNull().default(false),
    assigneeId: uuid("assignee_id").references(() => members.id, { onDelete: "set null" }),
    dueOn: date("due_on"),
    doneAt: timestamp("done_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("todos_project_idx").on(t.projectId)],
);

export const fileKind = pgEnum("file_kind", ["contract", "drawing", "permit", "warranty", "other"]);

/** Contracts, drawings, permits and warranties. Private unless shared. */
export const projectFiles = pgTable(
  "project_files",
  {
    id: id(),
    projectId: project(),
    uploadedBy: uuid("uploaded_by").references(() => members.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    kind: fileKind("kind").notNull().default("other"),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    data: bytea("data").notNull(),
    shared: boolean("shared").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index("project_files_project_idx").on(t.projectId)],
);

/** A finish the client picks, with money set aside for it in the quote. A pick above or below the allowance becomes a change order. */
export const selections = pgTable(
  "selections",
  {
    id: id(),
    projectId: project(),
    title: text("title").notNull(),
    detail: text("detail"),
    /** Before tax, like the quote's own lines. */
    allowanceCents: integer("allowance_cents").notNull(),
    dueOn: date("due_on"),
    chosenOptionId: uuid("chosen_option_id"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    changeOrderId: uuid("change_order_id").references(() => changeOrders.id, { onDelete: "set null" }),
    createdAt: createdAt(),
  },
  (t) => [index("selections_project_idx").on(t.projectId)],
);

export const selectionOptions = pgTable(
  "selection_options",
  {
    id: id(),
    selectionId: uuid("selection_id")
      .notNull()
      .references(() => selections.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    priceCents: integer("price_cents").notNull(),
  },
  (t) => [index("selection_options_selection_idx").on(t.selectionId, t.position)],
);
