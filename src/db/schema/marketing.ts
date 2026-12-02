import { pgTable, text } from "drizzle-orm/pg-core";
import { createdAt, id } from "./_shared";

export const leads = pgTable("leads", {
  id: id(),
  email: text("email").notNull().unique(),
  source: text("source").notNull().default("site"),
  createdAt: createdAt(),
});

export const demoRequests = pgTable("demo_requests", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  company: text("company"),
  crewSize: text("crew_size"),
  message: text("message"),
  createdAt: createdAt(),
});
