import { RevealObserver } from "@/components/site/reveal-observer";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { ToastProvider } from "@/components/ui/toast";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <ToastProvider>
      <div className="landing">
        <SiteNav />
        <main className="layer">{children}</main>
        <SiteFooter />
      </div>
      <RevealObserver />
    </ToastProvider>
  );
}
