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
        <p>See what changed, who approved it and what it cost. Give clients one place to follow the renovation.</p>
        <div className="open__acts">
          <Link className="action" href="/sign-up">
            Start a project
          </Link>
          <Link className="action open__second" href="#sample">
            View a sample job
          </Link>
        </div>
      </div>
      <div className="wrap">
        <HeroProduct />
      </div>
    </section>
  );
}
