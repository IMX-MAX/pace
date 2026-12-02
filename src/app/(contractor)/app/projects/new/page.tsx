import { IconHomeFilled } from "@tabler/icons-react";
import type { Metadata } from "next";
import { NewProjectForm } from "@/components/app/new-project-form";
import { Page, Topbar } from "@/components/app/topbar";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "New job", robots: { index: false } };

export default async function NewProjectPage() {
  await requireMember();
  return (
    <>
      <Topbar><span className="tpill"><IconHomeFilled className="ti" size={16} aria-hidden />New job</span></Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>New job</h1><p>Start with the basics. You can change any of it later.</p></div></header>
        <NewProjectForm />
      </Page>
    </>
  );
}
