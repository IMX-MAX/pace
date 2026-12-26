import Link from "next/link";
import { TileWall } from "@/components/art/tile-wall";
import { HeroProduct } from "./hero-product";

export function Hero() {
  return (
    <section className="open">
      <TileWall />
      <div className="wrap open__copy">
        <p className="open__kicker mono">Renovation software for contractors</p>
        <h1>
          Quotes, changes, and client
          <br />
          updates in one place.
        </h1>
        <p>Build itemized quotes, get change orders approved from a phone, track job costs privately, and give your client one simple link to follow the work. No login needed for homeowners.</p>
        <div className="open__acts">
          <Link className="action" href="/sign-up">
            Start a project
          </Link>
          <Link className="action open__second" href="#sample">
            See a sample job
          </Link>
        </div>
      </div>
      <div className="wrap">
        <HeroProduct />
      </div>
    </section>
  );
}
