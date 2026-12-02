import { boolean, customType, index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const memberRole = pgEnum("member_role", ["owner", "lead", "office", "subcontractor"]);

/** A contractor company. Everything private hangs off an organization. */
export const organizations = pgTable("organizations", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoKey: text("logo_key"),
  logoData: bytea("logo_data"),
  logoType: text("logo_type"),
  /** Hex color used for accents on the client link. */
  brandColor: text("brand_color"),
  email: text("email"),
  website: text("website"),
  /** Client link options. */
  portalWelcome: text("portal_welcome"),
  portalShowPhotos: boolean("portal_show_photos").notNull().default(true),
  portalShowTimeline: boolean("portal_show_timeline").notNull().default(true),
  portalShowHistory: boolean("portal_show_history").notNull().default(true),
  portalShowContact: boolean("portal_show_contact").notNull().default(true),
  trade: text("trade"),
  city: text("city"),
  phone: text("phone"),
  /** Default for new quotes; each quote keeps its own copy. */
  taxRateBps: integer("tax_rate_bps").notNull().default(1300),
  setupDismissedAt: timestamp("setup_dismissed_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const members = pgTable(
  "members",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    /** Neon Auth (Better Auth) user id. */
    userId: text("user_id").notNull().unique(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    role: memberRole("role").notNull().default("lead"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("members_org_email_idx").on(t.organizationId, t.email)],
);

/** Homeowners. They never get an account; they reach a project by its client link. */
export const clients = pgTable(
  "clients",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    email: text("email"),
    phone: text("phone"),
    createdAt: createdAt(),
  },
  (t) => [index("clients_org_idx").on(t.organizationId)],
);
