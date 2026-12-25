"use client";

import { IconArrowRight, IconCalendar, IconCheck, IconUsers } from "@/lib/icons";
import Link from "next/link";
import { useState } from "react";
import { Segmented } from "@/components/ui/segmented";
import { type Billing, enterprisePlan, starterPlan } from "@/content/pricing";

/* Monthly / annual toggle; prices and billing notes swap with a short blur. */
export function PricingTiers() {
  const [billing, setBilling] = useState<Billing>("annual");

  return (
    <>
      <div className="lsec__head lsec__head--center" style={{ marginTop: -24 }}>
        <Segmented
          label="Billing period"
          value={billing}
          onChange={setBilling}
          options={[
            { value: "monthly", label: "Monthly" },
            { value: "annual", label: "Annually · save 20%" },
          ]}
        />
      </div>
      <div className="tiers tiers--two">
        <div className="card tier tier--pro" data-reveal>
          <div className="row">
            <div>
              <div className="kicker">Plan / crew</div>
              <div className="t-heading">{starterPlan.name}</div>
              <div className="t-caption muted">{starterPlan.audience}</div>
            </div>
            <span className="spacer" />
            <span className="badge tier__badge">
              <IconUsers className="ti" size={16} aria-hidden />3 users included
            </span>
          </div>
          <div>
            <div className="tier__price">
              <span key={billing} className="price-swap price-swap--in">{starterPlan.price[billing]}</span>
              <small> / month</small>
            </div>
            <div key={billing} className="t-caption muted tier__bill price-swap--in">{starterPlan.note[billing]}</div>
          </div>
          <Features items={starterPlan.features} />
          <Link className="squish squish--block tier__cta" href="/sign-in" style={{ textDecoration: "none" }}>
            Get started
            <IconArrowRight className="ti" size={16} aria-hidden />
          </Link>
        </div>
        <div className="card tier" data-reveal style={{ "--d": 1 } as React.CSSProperties}>
          <div className="row">
            <div>
              <div className="kicker">Plan / builders</div>
              <div className="t-heading">{enterprisePlan.name}</div>
              <div className="t-caption muted">{enterprisePlan.audience}</div>
            </div>
          </div>
          <div>
            <div className="tier__price">Custom</div>
            <div className="t-caption muted tier__bill">Priced for your team size and workflow.</div>
          </div>
          <Features items={enterprisePlan.features} />
          <Link className="btn btn--outline tier__cta" href="/demo" style={{ justifyContent: "center", height: 40, textDecoration: "none" }}>
            <IconCalendar className="ti" size={16} aria-hidden />
            Book a demo
          </Link>
        </div>
      </div>
    </>
  );
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="tier__feat">
      {items.map((f) => (
        <li key={f}>
          <IconCheck className="ti" size={16} aria-hidden />
          {f}
        </li>
      ))}
    </ul>
  );
}
