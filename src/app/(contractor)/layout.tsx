import { Suspense } from "react";
import { ContractorShell } from "@/components/app/contractor-shell";
import { JobEditorProvider } from "@/components/app/job-editor";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ContextMenuProvider } from "@/components/ui/context-menu";
import { ToastProvider } from "@/components/ui/toast";

/* Contractor back office. Every page below checks the session itself; proxy.ts redirects signed-out visitors first. */
export default function ContractorLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
        <ContextMenuProvider>
          <JobEditorProvider>
          <Suspense fallback={<ShellSkeleton />}>
            <ContractorShell>{children}</ContractorShell>
            <LiveRefresh />
          </Suspense>
          </JobEditorProvider>
        </ContextMenuProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}

function ShellSkeleton() {
  return (
    <div className="app" aria-busy="true">
      <aside className="sidebar" />
      <main className="main">
        <div className="topbar" />
        <div className="main__scroll">
          <div className="page">
            <div className="grid g4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="card kpi skel" style={{ height: 104 }} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
