import { EmptyArt } from "@/components/art/empty-art";
import { IconFileDollarFilled, IconPlus } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { QuoteBadge } from "@/components/app/status-badge";
import { Page, Topbar } from "@/components/app/topbar";
import { relativeDays } from "@/lib/dates";
import { cents } from "@/lib/money";
import { loadOrg } from "@/server/queries/org";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Quotes", robots: { index: false } };

const GROUPS = [
  { title: "Out for approval", match: ["sent", "viewed"] },
  { title: "Drafts", match: ["draft"] },
  { title: "Approved", match: ["approved"] },
  { title: "Declined", match: ["declined"] },
];

export default async function QuotesPage() {
  const { org } = await requireMember();
  const jobs = (await loadOrg(org.id)).filter((j) => j.quote);
  return (
    <>
      <Topbar actions={<Link className="tpill" href="/app/projects/new" style={{ textDecoration: "none" }}><IconPlus className="ti" size={16} aria-hidden />New job</Link>}>
        <span className="tpill"><IconFileDollarFilled className="ti" size={16} aria-hidden />Quotes</span>
      </Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Quotes</h1><p>Every job starts with one. Drafts save as you type.</p></div></header>
        {jobs.length === 0 && <div className="card empty"><EmptyArt scene="street" /><p>No quotes yet. Create a job to start one.</p><Link className="squish" href="/app/projects/new">New job</Link></div>}
        <div className="stack" style={{ gap: 12 }}>
          {GROUPS.map((g) => {
            const rows = jobs.filter((j) => g.match.includes(j.quote!.status));
            if (!rows.length) return null;
            return (
              <section key={g.title} className="card card--stack">
                <div className="panel__head" style={{ paddingBottom: 8 }}><h3>{g.title}</h3><span className="badge">{rows.length}</span></div>
                {rows.map((j) => {
                  const q = j.quote!;
                  const editable = q.status !== "approved";
                  return (
                    <Link key={q.id} className="list-row" href={editable ? `/app/projects/${j.project.id}/quote` : `/app/projects/${j.project.id}`}>
                      <div style={{ minWidth: 0 }}>
                        <div className="truncate" style={{ fontWeight: 500 }}>{j.project.name}</div>
                        <div className="t-caption muted truncate">
                          {q.number} · {j.client?.name}
                          {q.sentAt && q.status !== "approved" ? ` · sent ${relativeDays(q.sentAt)}` : ""}
                          {q.approvedAt ? ` · approved ${relativeDays(q.approvedAt)}` : ""}
                        </div>
                      </div>
                      <QuoteBadge status={q.status} />
                      <span className="num" style={{ fontWeight: 500, minWidth: 84, textAlign: "right" }}>{cents(q.total)}</span>
                    </Link>
                  );
                })}
              </section>
            );
          })}
        </div>
      </Page>
    </>
  );
}
