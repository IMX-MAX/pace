import type { Metadata } from "next";
import { PaceLogo } from "@/components/brand/pace-logo";

export const metadata: Metadata = { title: "Your project", robots: { index: false, follow: false } };

export default function ClientLinkPage() {
  return (
    <main className="placeholder-page">
      <PaceLogo />
      <h1>Client link</h1>
      <p>This page will look up the project by its link token and show progress, decisions and the agreed total. No account needed.</p>
    </main>
  );
}
