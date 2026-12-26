import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page, Topbar } from "@/components/app/topbar";
import { Paper } from "@/components/paper/paper";
import { paperDoc } from "@/components/paper/paper-doc";
import { PrintButton } from "@/components/paper/print-button";
import { IconArrowLeft } from "@/lib/icons";
import { loadSharedRecord, projectInOrg } from "@/server/queries/project";
import { requireMember } from "@/server/session";

type Props = { params: Promise<{ id: string; doc: string }> };

async function load({ params }: Props) {
  const [{ id, doc }, { org }] = await Promise.all([params, requireMember()]);
  if (!(await projectInOrg(org.id, id))) return null;
  const r = await loadSharedRecord(id);
  const paper = r && paperDoc(r, org, doc, { client: false });
  return paper ? { id, doc, org, r, paper } : null;
}

/** The browser names a saved PDF after the page's title. */
export async function generateMetadata(props: Props): Promise<Metadata> {
  const found = await load(props);
  return { title: found ? { absolute: found.paper.file } : "Not found", robots: { index: false } };
}

export default async function PrintPage(props: Props) {
  const found = await load(props);
  if (!found) notFound();
  const { id, doc, org, r, paper } = found;
  const back = doc === "bill" ? `/app/projects/${id}/bill` : `/app/projects/${id}?tab=${doc === "quote" ? "quote" : "money"}`;
  return (
    <>
      <Topbar actions={<PrintButton />}>
        <Link className="tpill" href={back}><IconArrowLeft className="ti" size={14} aria-hidden />{r.project.name}</Link>
      </Topbar>
      <Page><Paper doc={paper} org={org} r={r} /></Page>
    </>
  );
}
