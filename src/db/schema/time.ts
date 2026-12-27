import { sql } from "drizzle-orm";
import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";
import { members, organizations } from "./organizations";
import { projects } from "./projects";
import { quoteSections } from "./quotes";

/** One stretch of work on one job. Contractor-only: never load this for the client link. */
export const timeEntries = pgTable(
  "time_entries",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    memberId: uuid("member_id").references(() => members.id, { onDelete: "set null" }),
    /** Kept so hours still say whose they were after someone leaves the team. */
    memberName: text("member_name").notNull(),
    /** The quote section worked on, so the cost counts against its budget. */
    sectionId: uuid("section_id").references(() => quoteSections.id, { onDelete: "set null" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    /** Finished breaks, plus the one under way if `breakStartedAt` is set. */
    breakMinutes: integer("break_minutes").notNull().default(0),
    breakStartedAt: timestamp("break_started_at", { withTimezone: true }),
    /** The person's hourly cost when the entry was made. Null until an owner sets one. */
    hourlyCostCents: integer("hourly_cost_cents"),
    note: text("note"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index("time_entries_org_started_idx").on(t.organizationId, t.startedAt),
    index("time_entries_project_idx").on(t.projectId),
    // One running clock per person, whatever two phones do at once.
    uniqueIndex("time_entries_running_idx").on(t.memberId).where(sql`${t.endedAt} is null`),
  ],
);
