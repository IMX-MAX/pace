import Link from "next/link";
import { IconMicrophone } from "@/lib/icons";

const Row = ({ name, note, value }: { name: string; note?: string; value?: React.ReactNode }) => (
  <div className="fcard__row">
    <span>
      {name} {note ? <small>{note}</small> : null}
    </span>
    {value ? <b>{value}</b> : null}
  </div>
);

/* What Pace does, one card each, with a corner of the real thing filled from the sample job. */
const cards = [
  {
    href: "/product#quotes",
    title: "Quotes",
    line: "Priced line by line, and approved from a phone.",
    shot: (
      <>
        <Row name="Demolition and haul-away" value="$2,850" />
        <Row name="Electrical and plumbing" value="$6,740" />
        <Row name="Cabinets and counters" value="$17,900" />
        <Row name="Deposit on approval" note="25%" value="Calculated" />
      </>
    ),
  },
  {
    href: "/product#voice",
    title: "Quotes by voice",
    line: "Say the work out loud. Pace writes it up.",
    shot: (
      <>
        <div className="fcard__mic" aria-hidden>
          <IconMicrophone size={18} />
          <span className="fcard__wave">
            {[6, 12, 20, 9, 16, 22, 11, 7, 18, 13, 8, 15, 21, 10, 6].map((h, i) => (
              <i key={i} style={{ "--h": `${h}px`, "--i": i } as React.CSSProperties} />
            ))}
          </span>
        </div>
        <Row name="Pot lights" note="10 ea" value="$1,650" />
        <Row name="Shaker cabinets" note="22 lin ft" value="$13,420" />
        <Row name="Laminate counters" note="56 sq ft" value="$4,480" />
      </>
    ),
  },
  {
    href: "/product#changes",
    title: "Change orders",
    line: "Clients see the price and any extra days, then tap to approve.",
    shot: (
      <>
        <Row name="Two new kitchen outlets" value="+$320" />
        <Row name="Finish date" value="No change" />
        <Row name="Under-cabinet lights" note="CO-3" value={<span className="fcard__ok">Approved</span>} />
        <Row name="Quartz counters" note="CO-1" value={<span className="fcard__ok">Approved</span>} />
      </>
    ),
  },
  {
    href: "/product#progress",
    title: "Progress and photos",
    line: "Clients see where things stand without calling.",
    shot: (
      <>
        <Row name="42% complete" value="Finishes Dec 18" />
        <div className="fcard__meter" aria-hidden>
          <i />
        </div>
        <Row name="Rough-in" value={<span className="fcard__ok">Done</span>} />
        <Row name="Cabinets" value="In progress" />
        <Row name="Backsplash" value="Up next" />
      </>
    ),
  },
  {
    href: "/product#billing",
    title: "Final bills",
    line: "Every line is something your client already agreed to.",
    shot: (
      <>
        <Row name="Cabinets and counters" note="Quote §3" value="$17,900" />
        <Row name="Quartz counters" note="CO-1" value="+$2,850" />
        <Row name="Keep the pantry door" note="CO-2" value="−$180" />
        <Row name="Before tax" value="$41,230" />
      </>
    ),
  },
  {
    href: "/product#portal",
    title: "Client link",
    line: "One private page. Nothing to sign up for.",
    shot: (
      <>
        <Row name="Hi Maria, the cabinets are in." />
        <Row name="Needs your decision" value="1" />
        <Row name="Agreed total" value="$40,910" />
        <Row name="Message Sam" value="→" />
      </>
    ),
  },
];

export function Features() {
  return (
    <section className="band" id="features">
      <div className="wrap">
        <header className="band__head">
          <h2>The whole job, in one place.</h2>
        </header>
        <div className="feats">
          {cards.map((c) => (
            <Link key={c.href} href={c.href} className="fcard">
              <h3>{c.title}</h3>
              <p>{c.line}</p>
              <div className="fcard__shot" aria-hidden>
                <div className="fcard__ui">{c.shot}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
