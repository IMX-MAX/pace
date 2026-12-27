import { boolean, customType, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
import { createdAt, id, updatedAt } from "./_shared";
import type { ClientPage } from "@/lib/client-page";
import type { JobArt } from "@/lib/job-art";
import type { Marks } from "@/lib/marks";
import type { Step } from "@/lib/schedule-plan";
import { clients, members, organizations } from "./organizations";

export const projectStatus = pgEnum("project_status", ["quoting", "active", "complete", "archived"]);
export const phaseStatus = pgEnum("phase_status", ["todo", "next", "active", "done"]);

export const projects = pgTable(
  "projects",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    clientId: uuid("client_id").references(() => clients.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    address: text("address"),
    status: projectStatus("status").notNull().default("quoting"),
    startsOn: date("starts_on"),
    finishesOn: date("finishes_on"),
    /** Unguessable token behind the client's no-account link. */
    clientLinkToken: text("client_link_token").notNull().unique(),
    clientHeadline: text("client_headline"),
    icon: text("icon"),
    /** Tint for the job's icon, from the swatch palette or a hex. */
    color: text("color"),
    /** What the job's banner shows, composed from its name and quote. */
    art: jsonb("art").$type<JobArt>(),
    /** How this client's page is arranged. Null uses the standard layout. */
    clientPage: jsonb("client_page").$type<ClientPage>(),
    /** Changes to the page the contractor hasn't published yet. Never sent to the client. */
    clientPageDraft: jsonb("client_page_draft").$type<ClientPage>(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("projects_org_status_idx").on(t.organizationId, t.status)],
);

export const phases = pgTable(
  "phases",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    name: text("name").notNull(),
    icon: text("icon"),
    startsOn: date("starts_on"),
    endsOn: date("ends_on"),
    status: phaseStatus("status").notNull().default("todo"),
    blockedReason: text("blocked_reason"),
  },
  (t) => [index("phases_project_idx").on(t.projectId, t.position)],
);

export const photos = pgTable(
  "photos",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    phaseId: uuid("phase_id").references(() => phases.id, { onDelete: "set null" }),
    caption: text("caption"),
    /** Object-storage key once photos move out of Postgres; until then the resized image lives in `data`. */
    storageKey: text("storage_key"),
    contentType: text("content_type"),
    data: bytea("data"),
    /** Circles, arrows and notes drawn over the photo. The photo itself is never changed. */
    marks: jsonb("marks").$type<Marks>(),
    marksShared: boolean("marks_shared").notNull().default(false),
    markedAt: timestamp("marked_at", { withTimezone: true }),
    takenAt: timestamp("taken_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("photos_project_idx").on(t.projectId)],
);

/** A company's own schedules, kept to fill in the next job. Days are counted in working days from the start. */
export const scheduleTemplates = pgTable(
  "schedule_templates",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    steps: jsonb("steps").$type<Step[]>().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("schedule_templates_org_idx").on(t.organizationId)],
);

/** Client choices with no price difference, e.g. a grout color. */
export const decisions = pgTable(
  "decisions",
  {
    id: id(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    blocksPhaseId: uuid("blocks_phase_id").references(() => phases.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    icon: text("icon"),
    options: text("options").array().notNull().default([]),
    choice: text("choice"),
    dueOn: date("due_on"),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index("decisions_project_idx").on(t.projectId)],
);

/** Contractor-only. Never exposed through the client link. */
export const internalNotes = pgTable("internal_notes", {
  id: id(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, { onDelete: "cascade" }),
  authorId: uuid("author_id").references(() => members.id, { onDelete: "set null" }),
  title: text("title"),
  /** Markdown. */
  body: text("body").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});
