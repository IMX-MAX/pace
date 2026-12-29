import { missingMetadata, PageMissing } from "@/components/site/page-missing";
import { RootDocument, siteMetadata, siteViewport } from "@/components/site/root-document";

export const metadata = { ...siteMetadata, ...missingMetadata, title: "Page not found · Pace" };
export const viewport = siteViewport;

/** For addresses that match nothing at all. */
export default function GlobalNotFound() {
  return <RootDocument><PageMissing /></RootDocument>;
}
