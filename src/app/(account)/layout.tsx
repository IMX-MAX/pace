import Link from "next/link";
import { AuthShowcase } from "@/components/auth/auth-showcase";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-split pace">
      <div className="auth-split__main">
        <header className="auth-split__head">
          <Link href="/" className="pace-lockup" aria-label="Pace home"><PaceLogo /></Link>
          <ThemeToggle className="icon-btn" />
        </header>
        <main className="auth-split__form">{children}</main>
        <footer className="auth-split__foot">
          <span>© {new Date().getFullYear()} Pace</span>
          <Link href="/pricing">Pricing</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/demo">Book a demo</Link>
        </footer>
      </div>
      <AuthShowcase />
    </div>
  );
}
