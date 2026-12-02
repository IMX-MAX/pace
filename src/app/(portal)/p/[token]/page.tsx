import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalView } from "@/components/portal/portal-view";

export const metadata: Metadata = { title: "Your project", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ClientLinkPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <Suspense fallback={<div className="client"><div className="client__page"><div className="card skel" style={{ height: 260, marginTop: 64 }} /></div></div>}>
      <PortalView params={params} />
    </Suspense>
  );
}
