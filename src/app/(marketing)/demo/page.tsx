import { IconCircleCheckFilled } from "@tabler/icons-react";
import type { Metadata } from "next";
import { DemoForm } from "@/components/site/demo-form";
import { PageHero } from "@/components/site/page-hero";

export const metadata: Metadata = { title: "Book a demo", description: "A 20-minute walkthrough of Pace using one of your own jobs." };

const expect = ["We set up one of your real jobs together", "You see the client link exactly as your client will", "We answer questions about pricing, teams and importing"];

export default function DemoPage() {
  return (
    <>
      <PageHero eyebrow="Book a demo" title="See Pace with one of your own jobs." lead="Twenty minutes, on a call or on site. Bring a quote you've sent recently." />
      <section className="pagesec" style={{ paddingTop: 0 }}>
        <div className="wrap demo">
          <div className="demo__side">
            <h2>What to expect</h2>
            <ul>
              {expect.map((e) => (
                <li key={e}><IconCircleCheckFilled className="ti" size={16} aria-hidden />{e}</li>
              ))}
            </ul>
          </div>
          <DemoForm />
        </div>
      </section>
    </>
  );
}
