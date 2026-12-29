import { eq, inArray } from "drizzle-orm";
import { strToU8, zipSync } from "fflate";
import { getDb, schema } from "@/db";
import { csv, type Row } from "@/lib/csv";
import { allow } from "@/server/limit";
import { getMembership, isCrew } from "@/server/session";

const BINARY = new Set(["data", "logoData", "logoDarkData", "imageData"]);

const strip = (rows: Row[]) => rows.map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !BINARY.has(k))));
const ext = (type: string | null) => (type?.split("/")[1] ?? "bin").replace("svg+xml", "svg").replace("jpeg", "jpg");

/** Everything in the workspace as one ZIP: JSON, a CSV per table, and every photo, receipt, job file and logo. */
export async function GET() {
  const m = await getMembership().catch(() => null);
  if (!m?.member || !m.org) return new Response("Sign in first.", { status: 401 });
  if (isCrew(m)) return new Response("Only the office can export.", { status: 403 });
  // This reads everything the company has, so it isn't something to run in a loop.
  if (!allow(`export:${m.org.id}`, 5, 30)) return new Response("That's a lot of exports at once. Wait half an hour, then try again.", { status: 429 });
  const boss = m.member.role === "owner" || m.member.role === "admin";
  const db = getDb();
  const org = m.org;
  const projects = await db.select().from(schema.projects).where(eq(schema.projects.organizationId, org.id));
  const ids = projects.map((p) => p.id);
  const byProject = async <T extends typeof schema.phases | typeof schema.photos | typeof schema.decisions | typeof schema.internalNotes | typeof schema.changeOrders | typeof schema.jobCosts | typeof schema.receipts | typeof schema.invoices | typeof schema.payments | typeof schema.messages | typeof schema.quotes | typeof schema.progressInvoices | typeof schema.sectionBudgets | typeof schema.dailyLogs | typeof schema.todos | typeof schema.projectFiles | typeof schema.selections | typeof schema.signatures | typeof schema.timeEntries | typeof schema.teamComments>(t: T) =>
    ids.length ? ((await db.select().from(t as typeof schema.phases).where(inArray((t as typeof schema.phases).projectId, ids))) as Row[]) : [];
  const [clients, members, phases, photos, decisions, notes, changes, costs, receipts, invoices, payments, messages, quotes, progress, budgets, logs, todos, jobFiles, selections, signatures, time, teamNotes, schedules] = await Promise.all([
    db.select().from(schema.clients).where(eq(schema.clients.organizationId, org.id)) as Promise<Row[]>,
    db.select({ name: schema.members.name, email: schema.members.email, role: schema.members.role, createdAt: schema.members.createdAt }).from(schema.members).where(eq(schema.members.organizationId, org.id)) as Promise<Row[]>,
    byProject(schema.phases), byProject(schema.photos), byProject(schema.decisions), byProject(schema.internalNotes), byProject(schema.changeOrders),
    byProject(schema.jobCosts), byProject(schema.receipts), byProject(schema.invoices), byProject(schema.payments), byProject(schema.messages), byProject(schema.quotes),
    byProject(schema.progressInvoices), byProject(schema.sectionBudgets), byProject(schema.dailyLogs), byProject(schema.todos), byProject(schema.projectFiles), byProject(schema.selections), byProject(schema.signatures), byProject(schema.timeEntries), byProject(schema.teamComments),
    db.select().from(schema.scheduleTemplates).where(eq(schema.scheduleTemplates.organizationId, org.id)) as Promise<Row[]>,
  ]);
  const quoteIds = quotes.map((q) => q.id as string);
  const sections = quoteIds.length ? ((await db.select().from(schema.quoteSections).where(inArray(schema.quoteSections.quoteId, quoteIds))) as Row[]) : [];
  const sectionIds = sections.map((s) => s.id as string);
  const invoiceIds = invoices.map((i) => i.id as string);
  const receiptIds = receipts.map((r) => r.id as string);
  const selectionIds = selections.map((x) => x.id as string);
  const [lineItems, invoiceLines, receiptItems, selectionOptions] = await Promise.all([
    sectionIds.length ? (db.select().from(schema.quoteLineItems).where(inArray(schema.quoteLineItems.sectionId, sectionIds)) as Promise<Row[]>) : [],
    invoiceIds.length ? (db.select().from(schema.invoiceLines).where(inArray(schema.invoiceLines.invoiceId, invoiceIds)) as Promise<Row[]>) : [],
    receiptIds.length ? (db.select().from(schema.receiptItems).where(inArray(schema.receiptItems.receiptId, receiptIds)) as Promise<Row[]>) : [],
    selectionIds.length ? (db.select().from(schema.selectionOptions).where(inArray(schema.selectionOptions.selectionId, selectionIds)) as Promise<Row[]>) : [],
  ]);

  const [{ logoData, logoDarkData }] = await db.select({ logoData: schema.organizations.logoData, logoDarkData: schema.organizations.logoDarkData }).from(schema.organizations).where(eq(schema.organizations.id, org.id));
  // What each person costs an hour is for owners and admins, here as in the app.
  const hours = boss ? time : time.map(({ hourlyCostCents: _, ...t }) => t);
  const jobCosts = boss ? costs : costs.filter((c) => !c.timeEntryId);
  const tables: Record<string, Row[]> = {
    projects: projects as Row[], clients, members, quotes, quote_sections: sections, quote_line_items: lineItems, phases, photos, decisions, change_orders: changes,
    job_costs: jobCosts, receipts, receipt_items: receiptItems, internal_notes: notes, invoices, invoice_lines: invoiceLines, payments, messages,
    progress_invoices: progress, section_budgets: budgets, daily_logs: logs, todos, files: jobFiles, selections, selection_options: selectionOptions, signatures, hours,
    team_notes: teamNotes, saved_schedules: schedules,
  };
  const files: Record<string, Uint8Array> = {
    "workspace.json": strToU8(JSON.stringify({ exportedAt: new Date().toISOString(), company: org, ...Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, strip(v)])) }, null, 2)),
    "README.txt": strToU8(`Pace export for ${org.name}\nworkspace.json has everything. csv/ has one file per table. Money is in cents.\n`),
  };
  for (const [name, rows] of Object.entries(tables)) files[`csv/${name}.csv`] = strToU8(csv(rows, BINARY));
  for (const p of photos) if (p.data) files[`photos/${p.id}.${ext(p.contentType as string)}`] = new Uint8Array(p.data as Buffer);
  for (const r of receipts) if (r.imageData) files[`receipts/${r.id}.${ext(r.imageType as string)}`] = new Uint8Array(r.imageData as Buffer);
  for (const o of selectionOptions) if (o.imageData) files[`selections/${o.id}.${ext(o.imageType as string)}`] = new Uint8Array(o.imageData as Buffer);
  for (const f of jobFiles) files[`files/${String(f.id).slice(0, 8)}-${String(f.name).replace(/[^\w.\- ]+/g, "_")}`] = new Uint8Array(f.data as Buffer);
  if (logoData) files[`logo.${ext(org.logoType)}`] = new Uint8Array(logoData);
  if (logoDarkData) files[`logo-dark.${ext(org.logoDarkType)}`] = new Uint8Array(logoDarkData);

  const zip = zipSync(files, { level: 6 });
  const slug = org.slug || "workspace";
  return new Response(new Uint8Array(zip), {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="pace-${slug}-${new Date().toISOString().slice(0, 10)}.zip"`, "Cache-Control": "no-store" },
  });
}
