import {
  integer, index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";
import { members, organizations } from "./organizations";
import { projects } from "./projects";

export const messageAuthor = pgEnum("message_author", ["contractor", "client"]);

/** One thread per job, shared between the contractor and the client link. */
export const messages = pgTable(
  "messages",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    author: messageAuthor("author").notNull(),
    memberId: uuid("member_id").references(() => members.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("messages_project_idx").on(t.projectId, t.createdAt)],
);

/** What the contractor's bell shows: things clients did on their link. */
export const notifications = pgTable(
  "notifications",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    projectId: uuid("project_id").references(() => projects.id, { onDelete: "cascade" }),
    /** Set when it's for one person, like a tag. Empty means everyone in the office sees it. */
    memberId: uuid("member_id").references(() => members.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    href: text("href"),
    /** How many events this item stands for, e.g. a burst of messages. */
    count: integer("count").notNull().default(1),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("notifications_org_idx").on(t.organizationId, t.createdAt)],
);
