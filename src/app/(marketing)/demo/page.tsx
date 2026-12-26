import type { Metadata } from "next";
import { DemoForm } from "@/components/site/demo-form";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Book a free demo", description: "We show you Pace in 20 minutes, using one of your own jobs." };

const expect = ["We set up one of your real jobs together", "You see the client link exactly as your client will", "We answer questions about pricing, your crew and moving your jobs over"];

export default function DemoPage() {
  return (
    <PageHero
      title="See Pace with one of your own jobs."
      lead="Free, twenty minutes, on a call or on site. Bring a quote you've sent recently."
      panel={
        <div className="panes panes--form">
          <div className="pane">
            <header>
              <h2>Request a time</h2>
              <span className="mono">20 minutes</span>
            </header>
            <DemoForm />
          </div>
          <div className="pane">
            <header>
              <h2>What to expect</h2>
            </header>
            <ul className="pane__ticks">
              {expect.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        </div>
      }
    />
  );
}
