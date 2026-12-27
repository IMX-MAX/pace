import { InfoTip } from "@/components/ui/info-tip";
import { IconHomeFilled } from "@/lib/icons";
import type { Metadata } from "next";
import { JobWizard } from "@/components/app/job-wizard/job-wizard";
import { Page, Topbar } from "@/components/app/topbar";
import { loadClients } from "@/server/queries/clients";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "New job", robots: { index: false } };

export default async function NewProjectPage({ searchParams }: { searchParams: Promise<{ client?: string }> }) {
  const [{ org }, { client }] = await Promise.all([requireMember(), searchParams]);
  const clients = await loadClients(org.id);
  return (
    <>
      <Topbar><span className="tpill"><IconHomeFilled className="ti" size={16} aria-hidden />New job</span></Topbar>
      <Page>
        <header className="dash-head rise"><div className="with-tip"><h1 className="t-title" style={{ margin: 0 }}>New job</h1><InfoTip>Three quick steps, then you&apos;re in the quote builder.</InfoTip></div></header>
        <JobWizard orgName={org.name} clients={clients} initialClientId={clients.some((c) => c.id === client) ? client : undefined} />
      </Page>
    </>
  );
}
