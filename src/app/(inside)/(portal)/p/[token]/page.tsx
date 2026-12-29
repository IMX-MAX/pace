import type { Metadata } from "next";
import { Suspense } from "react";
import { PortalView } from "@/components/portal/portal-view";

export const metadata: Metadata = { title: "Your project", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function ClientLinkPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ draft?: string }> }) {
  return (
    <Suspense fallback={<div className="client"><div className="client__page"><div className="card skel" style={{ height: 260, marginTop: 64 }} /></div></div>}>
      <PortalView params={params} searchParams={searchParams} />
    </Suspense>
  );
}
