"use client";

import { IconArrowRight, IconCalendar, IconCameraFilled, IconCircleCheckFilled } from "@/lib/icons";
import Link from "next/link";
import { HeroPhone } from "./hero-phone";

export function Hero() {
  return (
    <section className="hero2" id="top">
      <div className="hero2__bg" aria-hidden>
        <span className="hero2__glow hero2__glow--warm" />
        <span className="hero2__glow hero2__glow--cool" />
      </div>
      <div className="hero__inner">
        <div className="wrap hero2__grid">
          <div>
            <h1 className="rise">
              The shared project record for <em>renovation contractors.</em>
            </h1>
            <p className="lead rise" style={{ "--i": 1 } as React.CSSProperties}>
              Quote, track progress, approve changes and bill, all in one link your client opens without an account.
            </p>
            <div className="hero__cta rise" style={{ "--i": 2 } as React.CSSProperties}>
              <Link className="squish btn-lg" href="/pricing">
                Get started
                <IconArrowRight className="ti" size={16} aria-hidden />
              </Link>
              <Link className="btn btn--outline btn-lg" href="/demo">
                <IconCalendar className="ti" size={16} aria-hidden />
                Book a demo
              </Link>
            </div>
          </div>
          <div className="stage rise" style={{ "--i": 2 } as React.CSSProperties}>
            <div className="chip glass" style={{ "--z": -22, "--t": "6s", left: "-10%", top: "30%" } as React.CSSProperties}>
              <div>
                <span className="chip__ico">
                  <IconCircleCheckFilled className="ti" size={16} aria-hidden />
                </span>
                <div>
                  <b>Quote approved</b>
                  <span className="t-caption muted">Oct 16 · $37,359</span>
                </div>
              </div>
            </div>
            <div className="chip glass" style={{ "--z": 26, "--t": "7s", right: "-4%", top: "24%" } as React.CSSProperties}>
              <div>
                <span className="chip__ico">
                  <IconCameraFilled className="ti" size={16} aria-hidden />
                </span>
                <div>
                  <b>3 photos posted</b>
                  <span className="t-caption muted">Drywall, basement</span>
                </div>
              </div>
            </div>
            <HeroPhone />
          </div>
        </div>
      </div>
    </section>
  );
}
