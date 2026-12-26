import Link from "next/link";
import { TileWall } from "@/components/art/tile-wall";
import { HeroProduct } from "./hero-product";

export function Hero() {
  return (
    <section className="open">
      <TileWall />
      <div className="wrap open__copy">
        <h1>The renovation platform for residential contractors.</h1>
        <p>Quotes, changes and client updates in one place.</p>
        <div className="open__acts">
          <Link className="action" href="/sign-up">
            Start a project
          </Link>
          <Link className="action open__second" href="/demo">
            Not sure? Book a free demo
          </Link>
        </div>
      </div>
      <div className="wrap">
        <HeroProduct />
      </div>
    </section>
  );
}
