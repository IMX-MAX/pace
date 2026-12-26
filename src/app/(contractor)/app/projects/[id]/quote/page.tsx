import { IconFileDollarFilled } from "@/lib/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { QuoteEditor } from "@/components/app/quote-editor/quote-editor";
import { PaperLink } from "@/components/paper/print-button";
import { QuoteBadge } from "@/components/app/status-badge";
import { Page, Topbar } from "@/components/app/topbar";
import { aiReady } from "@/server/ai/mistral";
import { loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Quote", robots: { index: false } };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, { org }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) notFound();
  const r = await loadSharedRecord(id);
  if (!r?.quote) notFound();
  if (r.quote.status === "approved") redirect(`/app/projects/${id}`);
  const first = r.client?.name.split(" ")[0] ?? "the client";

  return (
    <>
      <Topbar actions={<><QuoteBadge status={r.quote.status} /><PaperLink href={`/app/projects/${id}/print/quote`} label="Print or PDF" /></>}>
        <Link className="tpill" href={`/app/projects/${id}`} style={{ textDecoration: "none" }}>
          <IconFileDollarFilled className="ti" size={16} aria-hidden />{r.project.name}
        </Link>
      </Topbar>
      <Page>
        <header className="dash-head rise">
          <div>
            <h1 className="t-title" style={{ margin: 0 }}>Quote {r.quote.number}</h1>
            <p>For {r.client?.name}{r.project.address ? ` · ${r.project.address}` : ""}. Saves as you type; {first} sees it once you send.</p>
          </div>
        </header>
        <QuoteEditor key={String(org.taxEnabled)} ai={aiReady()} taxEnabled={org.taxEnabled} quote={r.quote} projectId={id} clientFirst={first} token={r.project.clientLinkToken} />
      </Page>
    </>
  );
}
