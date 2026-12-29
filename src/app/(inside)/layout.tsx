import { headers } from "next/headers";
import { RootDocument, siteMetadata, siteViewport } from "@/components/site/root-document";

export const metadata = siteMetadata;
export const viewport = siteViewport;
/* Each visit has its own nonce, so nothing here can be built ahead of time. */
export const instant = false;

/** Everything behind a sign-in or a client link. It has its own root layout so that arriving from a marketing page loads a new page, with the strict script rules from src/proxy.ts. */
export default async function InsideLayout({ children }: { children: React.ReactNode }) {
  return <RootDocument nonce={(await headers()).get("x-nonce") ?? undefined}>{children}</RootDocument>;
}
