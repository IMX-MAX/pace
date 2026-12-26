import { InfoTip } from "@/components/ui/info-tip";
import type { Metadata } from "next";
import { Suspense } from "react";
import { JobWizard } from "@/components/app/job-wizard/job-wizard";
import { Steps } from "@/components/app/job-wizard/steps";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Your first job" };

export default function FirstJobPage() {
  return (
    <Suspense fallback={<div className="card skel" style={{ height: 420, width: "100%", maxWidth: 920 }} />}>
      <FirstJob />
    </Suspense>
  );
}

async function FirstJob() {
  const { org } = await requireMember();
  return (
    <ToastProvider>
      <ConfirmProvider>
      <div className="stack" style={{ gap: 16, width: "100%", maxWidth: 920, alignItems: "center" }}>
        <Steps steps={["Account", "Company", "First job"]} current={2} />
        <div style={{ textAlign: "center" }}>
          <h1 className="t-title" style={{ margin: 0 }}>
            Add your first job <InfoTip>Pick the client and the scope. Pace sets up the quote so you only fill in prices.</InfoTip>
          </h1>
        </div>
        <div style={{ width: "100%" }}>
          <JobWizard orgName={org.name} clients={[]} skipHref="/app" />
        </div>
      </div>
      </ConfirmProvider>
    </ToastProvider>
  );
}
