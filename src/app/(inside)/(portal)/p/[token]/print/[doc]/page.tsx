import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Paper } from "@/components/paper/paper";
import { paperDoc } from "@/components/paper/paper-doc";
import { PrintButton } from "@/components/paper/print-button";
import { IconArrowLeft } from "@/lib/icons";
import { loadPortal } from "@/server/queries/portal";

type Props = { params: Promise<{ token: string; doc: string }> };

async function load({ params }: Props) {
  const { token, doc } = await params;
  const p = await loadPortal(token);
  const paper = p && paperDoc(p, p.org, doc, { client: true });
  return paper ? { token, p, paper } : null;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await load(props);
  return { title: found ? { absolute: found.paper.file } : "Not found", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default function ClientPrintPage(props: Props) {
  return (
    <Suspense fallback={<div className="paper-page"><div className="card skel" style={{ height: 480 }} /></div>}>
      <ClientPaper {...props} />
    </Suspense>
  );
}

async function ClientPaper(props: Props) {
  const found = await load(props);
  if (!found) notFound();
  const { token, p, paper } = found;
  return (
    <div className="paper-page">
      <div className="paper-page__bar">
        <Link className="btn btn--outline" href={`/p/${token}`}><IconArrowLeft className="ti" size={14} aria-hidden />Back to your project</Link>
        <PrintButton />
      </div>
      <Paper doc={paper} org={p.org} r={p} />
    </div>
  );
}
