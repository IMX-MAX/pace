import Link from "next/link";
import type { Metadata } from "next";
import { DitherScene } from "@/components/art/dither-scene";
import { PaceLogo } from "@/components/brand/pace-logo";
import { IconArrowLeft, IconHome } from "@/lib/icons";

export const missingMetadata: Metadata = { title: "Page not found", robots: { index: false } };

export function PageMissing() {
  return (
    <main className="nf">
      <Link href="/" className="nf__logo" aria-label="Pace home"><PaceLogo /></Link>
      <section className="card nf__card rise">
        <div className="nf__code num" aria-hidden>404</div>
        <h1 className="t-heading">This page isn&apos;t on the job</h1>
        <p className="t-body muted">The link may be old, or the job, quote or client was moved or deleted. Check the address, or head back to somewhere you know.</p>
        <div className="nf__actions">
          <Link href="/app" className="btn btn--primary"><IconHome className="ti" size={16} aria-hidden />Go to dashboard</Link>
          <Link href="/" className="btn btn--outline"><IconArrowLeft className="ti" size={16} aria-hidden />Back to pace</Link>
        </div>
        <p className="t-caption muted">Client looking for your project? Ask your contractor to resend the link.</p>
      </section>
      <div className="nf__art" aria-hidden><DitherScene scene="site" /></div>
    </main>
  );
}
