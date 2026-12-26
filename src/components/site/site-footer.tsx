import Link from "next/link";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { DitherScene } from "@/components/art/dither-scene";
import { TileWall } from "@/components/art/tile-wall";
import { footerColumns } from "@/content/site";
import { EmailCapture } from "./email-capture";

export function SiteFooter() {
  return (
    <footer className="close">
      <div className="close__art" aria-hidden>
        <DitherScene scene="site" clear={[0.5, 0.46, 0.36, 0.6]} />
      </div>
      <div className="wrap close__call">
        <h2>Put your next job on record.</h2>
        <p>Send the first client link before the walkthrough is over. $50 CAD a month for a crew of three, billed annually.</p>
        <div className="close__acts">
          <Link className="action" href="/sign-up">
            Start a project
          </Link>
          <Link className="action action--quiet" href="/demo">
            Not sure? Book a free demo
          </Link>
        </div>
      </div>
      <div className="wrap close__grid">
        {footerColumns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3>{col.title}</h3>
            {col.links.map((l) => (
              <Link key={l.href} href={l.href}>
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
        <div className="close__news">
          <h3>Updates</h3>
          <p>New features and guides, by email.</p>
          <EmailCapture source="footer" className="close__form" />
        </div>
      </div>
      {/* The lockup, pressed into the paper. */}
      <div className="wrap close__stamp" aria-hidden>
        <i />
      </div>
      <p className="wrap close__base mono">
        <span>© 2026 Pace Labs Inc.</span>
        <ThemeToggle />
        <span className="close__made">
          Made in Toronto, Canada
          <DitherScene scene="flag" cell={1} />
        </span>
      </p>
      <div className="close__light">
        <TileWall wall="floor" />
      </div>
    </footer>
  );
}
