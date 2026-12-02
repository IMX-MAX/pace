import { ToastProvider } from "@/components/ui/toast";

/* Client portal: one no-account link per project, resolved by token. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="client-portal pace">{children}</div>
    </ToastProvider>
  );
}
