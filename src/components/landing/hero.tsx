import Link from "next/link";
import { TileWall } from "@/components/art/tile-wall";
import { HeroProduct } from "./hero-product";
import { RecordWord } from "./record-word";

export function Hero() {
  return (
    <section className="open">
      <TileWall />
      <div className="wrap open__copy">
        <h1>
          Every job, <br />
          on <RecordWord />
        </h1>
        <p>The renovation platform for residential contractors.</p>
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
