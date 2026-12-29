import { addDays } from "@/lib/dates";
import { csv } from "@/lib/csv";
import { costOf, timeInZone, weekStart, workedMinutes } from "@/lib/hours";
import { loadWeek } from "@/server/queries/time";
import { allow } from "@/server/limit";
import { getMembership } from "@/server/session";

/** One week of everyone's hours as a spreadsheet, for payroll. Owners and admins only. */
export async function GET(req: Request) {
  const m = await getMembership().catch(() => null);
  if (!m?.member || !m.org) return new Response("Sign in first.", { status: 401 });
  if (m.member.role !== "owner" && m.member.role !== "admin") return new Response("Only an owner or admin can download hours.", { status: 403 });
  if (!allow(`hours:${m.org.id}`, 30, 10)) return new Response("That's a lot of downloads at once. Wait a few minutes, then try again.", { status: 429 });
  const asked = new URL(req.url).searchParams.get("week") ?? "";
  if (!/^20\d{2}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(asked)) return new Response("Pick a week.", { status: 400 });
  const week = weekStart(asked);
  const rows = (await loadWeek(m.org.id, week)).filter((r) => r.endedAt).map((r) => {
    const minutes = workedMinutes(r);
    return {
      Person: r.memberName,
      Day: r.day,
      Job: r.job,
      Section: r.section ?? "",
      Start: timeInZone(r.startedAt),
      Finish: timeInZone(r.endedAt!),
      "Break (minutes)": r.breakMinutes,
      Hours: Number((minutes / 60).toFixed(2)),
      "Hourly cost": r.hourlyCostCents === null ? "" : r.hourlyCostCents / 100,
      Cost: r.hourlyCostCents === null ? "" : costOf(minutes, r.hourlyCostCents) / 100,
      Note: r.note ?? "",
    };
  }).sort((a, b) => a.Person.localeCompare(b.Person) || a.Day.localeCompare(b.Day) || a.Start.localeCompare(b.Start));
  const body = rows.length ? csv(rows) : "Person,Day,Job,Section,Start,Finish,Break (minutes),Hours,Hourly cost,Cost,Note";
  return new Response(`\uFEFF${body}`, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="hours-${week}-to-${addDays(week, 6)}.csv"`, "Cache-Control": "no-store" } });
}
