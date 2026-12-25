import Link from "next/link";
import { PaceLogo } from "@/components/brand/pace-logo";
import { TileWall } from "@/components/art/tile-wall";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="landing door">
      <div className="door__main">
        <header className="door__head">
          <Link href="/" aria-label="Pace home">
            <PaceLogo title="" />
          </Link>
          <ThemeToggle className="mast__icon" />
        </header>
        <main className="door__form">{children}</main>
        <p className="door__legal">
          By continuing you agree to our <Link href="/terms">terms</Link> and <Link href="/privacy">privacy policy</Link>.
        </p>
      </div>
      <div className="door__light">
        <TileWall wall="panel" />
      </div>
    </div>
  );
}
