import Image from "next/image";
import Link from "next/link";
import { HeroPhone } from "./hero-phone";
import { PixelWord } from "./pixel-word";

export function Hero() {
  return (
    <section className="hero-brand" id="top">
      <div className="hero-brand__plus" aria-hidden />
      <div className="wrap hero-brand__cover">
        <p className="kicker hero-brand__kicker">Renovation software</p>
        <div className="hero-brand__art">
          <Image
            className="hero-brand__art-light"
            src="/brand/residence.png"
            alt="ASCII drawing of a house with the front entry marked in signal orange"
            width={1600}
            height={1032}
            priority
          />
          <Image
            className="hero-brand__art-dark"
            src="/brand/assembly.png"
            alt="ASCII drawing of a house with the front entry marked in signal orange"
            width={1600}
            height={1032}
          />
        </div>
        <div className="hero-brand__copy">
          <h1>
            Every job,
            <br />
            on <PixelWord text="record." />
          </h1>
          <p className="lead">
            See what changed, who approved it and what it cost. Give clients one place to follow the renovation.
          </p>
          <div className="hero__cta">
            <Link className="btn-signal" href="/sign-up">
              Start a project
            </Link>
            <Link className="btn-quiet" href="#quote">
              View a sample job
            </Link>
          </div>
        </div>
      </div>
      <div className="wrap hero-brand__sample">
        <div className="hero-brand__sample-copy">
          <p className="kicker">Sample job / 014</p>
          <h2>Open the client link.</h2>
          <p>Maria can see the drywall update, the extra outlets, and the agreed total. Approve the change and the record updates on both sides.</p>
        </div>
        <HeroPhone />
      </div>
    </section>
  );
}
