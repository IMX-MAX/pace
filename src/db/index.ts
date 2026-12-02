import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function createDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  return drizzle(neon(url), { schema, casing: "snake_case" });
}

let db: ReturnType<typeof createDb> | undefined;

/** Pooled HTTP connection for request-time queries. Created on first use. */
export function getDb() {
  db ??= createDb();
  return db;
}

export { schema };
