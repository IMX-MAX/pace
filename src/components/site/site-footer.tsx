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
              <Words as="h2" text="Your next client deserves one link." />
              <p>Set up your first job in about ten minutes. Plans start at $50 a month for a crew of three.</p>
            </div>
            <EmailCapture source="footer" />
          </div>
          <div className="lfoot__cols">
            <div className="stack" style={{ gap: 14 }}>
              <span className="pace-lockup">
                <PaceLogo />
              </span>
              <span className="t-label muted" style={{ maxWidth: "30ch" }}>
                One shared record for every renovation, from the first quote to the final walkthrough.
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
