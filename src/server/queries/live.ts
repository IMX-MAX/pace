import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/** A cheap fingerprint of everything both sides see on one job. It changes whenever any of it does. */
export async function projectVersion(projectId: string): Promise<string> {
  const { rows } = await getDb().execute<{ v: string }>(sql`
    select md5(concat_ws('|',
      (select status::text || updated_at::text from projects where id = ${projectId}),
      (select string_agg(id::text || status::text || name || coalesce(starts_on::text, '') || coalesce(ends_on::text, ''), ',' order by id) from phases where project_id = ${projectId}),
      (select string_agg(id::text || status::text, ',' order by id) from change_orders where project_id = ${projectId}),
      (select string_agg(id::text || coalesce(decided_at::text, ''), ',' order by id) from decisions where project_id = ${projectId}),
      (select count(*)::text || coalesce(max(created_at)::text, '') from messages where project_id = ${projectId}),
      (select string_agg(status::text || updated_at::text, ',') from quotes where project_id = ${projectId}),
      (select string_agg(status::text, ',') from invoices where project_id = ${projectId}),
      (select count(*)::text || coalesce(sum(amount_cents), 0)::text from payments where project_id = ${projectId}),
      (select count(*)::text from photos where project_id = ${projectId}),
      (select string_agg(id::text || status::text, ',' order by id) from progress_invoices where project_id = ${projectId}),
      (select string_agg(id::text || coalesce(decided_at::text, ''), ',' order by id) from selections where project_id = ${projectId}),
      (select count(*)::text || coalesce(max(updated_at)::text, '') from daily_logs where project_id = ${projectId} and shared),
      (select string_agg(id::text, ',' order by id) from project_files where project_id = ${projectId} and shared)
    )) as v`);
  return rows[0]?.v ?? "";
}

/** Fingerprint for the back office: alerts plus anything a teammate changed on a job. */
export async function orgVersion(orgId: string): Promise<string> {
  const { rows } = await getDb().execute<{ v: string }>(sql`
    select md5(concat_ws('|',
      (select count(*)::text || coalesce(max(created_at)::text, '') || count(read_at)::text from notifications where organization_id = ${orgId}),
      (select count(*)::text || coalesce(max(updated_at)::text, '') from projects where organization_id = ${orgId})
    )) as v`);
  return rows[0]?.v ?? "";
}
