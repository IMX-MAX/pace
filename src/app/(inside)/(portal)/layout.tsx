import { ConfirmProvider } from "@/components/ui/confirm-dialog";
import { ToastProvider } from "@/components/ui/toast";

/* Client portal: one no-account link per project, resolved by token. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <ConfirmProvider>
      <div className="client-portal pace">{children}</div>
      </ConfirmProvider>
    </ToastProvider>
  );
}
