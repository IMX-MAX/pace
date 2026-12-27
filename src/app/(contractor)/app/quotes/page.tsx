import type { Metadata } from "next";
import { QuoteList } from "@/components/app/quote-list";
import { dayInZone } from "@/lib/dates";
import { loadOrg } from "@/server/queries/cached";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Quotes", robots: { index: false } };

const day = (d: Date | null) => (d ? dayInZone(d) : null);

export default async function QuotesPage() {
  const { org } = await requireMember();
  const jobs = await loadOrg(org.id);
  return (
    <QuoteList
      quotes={jobs.flatMap(({ project, client, quote: q }) =>
        q ? [{ id: q.id, jobId: project.id, token: project.clientLinkToken, job: project.name, number: q.number, client: client?.name ?? "", status: q.status, sent: day(q.sentAt), opened: day(q.viewedAt), approved: day(q.approvedAt), total: q.total }] : [],
      )}
    />
  );
}
