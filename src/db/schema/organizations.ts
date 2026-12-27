import { boolean, customType, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createdAt, id, updatedAt } from "./_shared";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const memberRole = pgEnum("member_role", ["owner", "admin", "member", "viewer", "crew"]);

/** A contractor company. Everything private hangs off an organization. */
export const organizations = pgTable("organizations", {
  id: id(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  logoKey: text("logo_key"),
  logoData: bytea("logo_data"),
  logoType: text("logo_type"),
  /** Optional logo for dark mode; the light logo is used when it's missing. */
  logoDarkData: bytea("logo_dark_data"),
  logoDarkType: text("logo_dark_type"),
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
  /** The contractor's own terms. Clients read them above the signature on a quote. */
  terms: text("terms"),
  trade: text("trade"),
  city: text("city"),
  phone: text("phone"),
  /** Default for new quotes; each quote keeps its own copy. */
  taxRateBps: integer("tax_rate_bps").notNull().default(1300),
  /** Off when the contractor handles tax outside Pace: quotes and bills show no tax line. */
  taxEnabled: boolean("tax_enabled").notNull().default(true),
  /** GST/HST registration number, printed on documents that charge tax. */
  taxNumber: text("tax_number"),
  /** Workspace feature switches and preferences. See src/content/preferences.ts. */
  prefs: jsonb("prefs").$type<Record<string, boolean | string>>().notNull().default({}),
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
    role: memberRole("role").notNull().default("member"),
    /** What an hour of this person's work costs the company. Owners and admins only. */
    hourlyCostCents: integer("hourly_cost_cents"),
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

/** Pending invitations to join a workspace. The token in the emailed link is the credential. */
export const invitations = pgTable(
  "invitations",
  {
    id: id(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    role: memberRole("role").notNull().default("member"),
    token: text("token").notNull().unique(),
    invitedBy: uuid("invited_by").references(() => members.id, { onDelete: "set null" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("invitations_org_email_idx").on(t.organizationId, t.email)],
);
