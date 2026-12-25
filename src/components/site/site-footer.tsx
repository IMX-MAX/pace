import Link from "next/link";
import { PaceLogo } from "@/components/brand/pace-logo";
import { footerColumns } from "@/content/site";
import { EmailCapture } from "./email-capture";
import { FooterReveal } from "./footer-reveal";
import { Words } from "./words";

export function SiteFooter() {
  return (
    <>
      <footer className="lfoot">
        <div className="wrap">
          <div className="lfoot__cta" data-reveal>
            <span className="lfoot__blueprint" />
            <div>
              <p className="kicker">Start a project</p>
              <Words as="h2" text="Every job, on record." />
              <p>Keep quotes, approvals, photos and receipts together for each job. Plans start at $50 a month for a crew of three.</p>
            </div>
            <EmailCapture source="footer" />
          </div>
          <div className="lfoot__cols">
            <div className="stack" style={{ gap: 14 }}>
              <span className="pace-lockup">
                <PaceLogo />
              </span>
              <span className="t-label muted" style={{ maxWidth: "30ch" }}>
                A shared record for every renovation. Quotes, approvals, photos and receipts in one place.
              </span>
            </div>
            {footerColumns.map((col) => (
              <div key={col.title}>
                <h4>{col.title}</h4>
                {col.links.map((l) => (
                  <Link key={l.href} href={l.href}>
                    {l.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="lfoot__word" aria-hidden>
            Pace
          </div>
          <div className="lfoot__base">
            <span>© 2026 Pace Labs Inc. Made in Toronto.</span>
            <span className="spacer" />
            <span className="status-dot" />
            <span>All systems normal</span>
          </div>
        </div>
      </footer>
      <FooterReveal />
    </>
  );
}
