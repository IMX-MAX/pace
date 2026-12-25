"use client";

import { useState } from "react";
import { LinkBar, LinkPage } from "@/components/preview/client-link";
import { AppRail, JobPage } from "@/components/preview/job-window";
import type { Decision } from "@/components/preview/record";
import { finalTotal, outletChange } from "@/content/sample-job";
import { money } from "@/lib/format";
import { IconCircleCheckFilled } from "@/lib/icons";

/* The contractor's job page and the client's link side by side. Approving on the phone updates both. */
export function HeroProduct() {
  const [decision, setDecision] = useState<Decision>("pending");
  const told =
    decision === "approved" ? `Approved. Your total is now ${money(finalTotal)}`
    : decision === "declined" ? "Change declined. Your contractor has been told"
    : "";

  return (
    <div className="duo">
      <div className="desk">
        <div className="desk__body real">
          <div className="desk__lights" aria-hidden>
            <i />
            <i />
            <i />
          </div>
          <div className="app" role="img" aria-label={`The contractor's job page. CO-${outletChange.number}, ${outletChange.title}, is ${decision}.`}>
            <AppRail tab="changes" waiting={decision === "pending"} />
            <div className="desk__page" aria-hidden inert>
              <JobPage tab="changes" decision={decision} />
            </div>
          </div>
        </div>
      </div>

      <div className="handset">
        <i aria-hidden />
        <i aria-hidden />
        <i aria-hidden />
        <i aria-hidden />
        <div className="handset__screen">
          <div className="handset__top" aria-hidden>
            <span>9:41</span>
            <i />
            <div>
              <svg viewBox="0 0 17 11" width="16" height="11" fill="currentColor">
                <rect x="0" y="7" width="3" height="4" rx="0.8" />
                <rect x="4.6" y="5" width="3" height="6" rx="0.8" />
                <rect x="9.2" y="2.5" width="3" height="8.5" rx="0.8" />
                <rect x="13.8" y="0" width="3" height="11" rx="0.8" />
              </svg>
              <svg viewBox="0 0 16 12" width="15" height="11" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
                <path d="M1.4 4.4a9.4 9.4 0 0 1 13.2 0M4 7.2a5.7 5.7 0 0 1 8 0" />
                <circle cx="8" cy="10" r="0.8" fill="currentColor" stroke="none" />
              </svg>
              <svg viewBox="0 0 26 12" width="24" height="11">
                <rect x="0.6" y="0.6" width="21" height="10.8" rx="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
                <rect x="2.4" y="2.4" width="14" height="7.2" rx="1.4" fill="currentColor" />
                <rect x="22.8" y="3.8" width="1.8" height="4.4" rx="0.8" fill="currentColor" />
              </svg>
            </div>
          </div>
          <div className="handset__view real real--phone client-portal">
            <div className="client">
              <LinkBar />
              {/* The page is scrolled to the part that needs an answer. */}
              <div className="handset__scroll">
                <LinkPage decision={decision} onDecide={setDecision} />
              </div>
            </div>
          </div>
          {told ? (
            <div className="handset__toast" role="status">
              <IconCircleCheckFilled size={16} aria-hidden />
              {told}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
