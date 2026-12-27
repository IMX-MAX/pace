"use client";

import { useState } from "react";
import { LinkBar, LinkPage } from "@/components/preview/client-link";
import type { Decision } from "@/components/preview/record";

/* The client's page, as they see it. The change on it can be approved. */
export function PortalDemo() {
  const [decision, setDecision] = useState<Decision>("pending");
  return (
    <div className="real demo demo--portal client-portal">
      <div className="client">
        <LinkBar />
        <LinkPage decision={decision} onDecide={setDecision} />
      </div>
    </div>
  );
}
