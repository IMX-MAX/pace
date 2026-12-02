import type { Metadata } from "next";
import Link from "next/link";
import { PaceLogo } from "@/components/brand/pace-logo";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default function DashboardPage() {
  return (
    <main className="placeholder-page">
      <PaceLogo />
      <h1>Contractor dashboard</h1>
      <p>Active jobs, quotes awaiting approval and client decisions will live here. The design is in <code>prototype/</code>.</p>
      <Link className="textlink" href="/">Back to the site</Link>
    </main>
  );
}
