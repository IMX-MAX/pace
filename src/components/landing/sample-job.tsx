"use client";

import { useState } from "react";
import { LinkBar, LinkPage } from "@/components/preview/client-link";
import { AppRail, JobPage } from "@/components/preview/job-window";
import { client, company, type Decision, messages } from "@/components/preview/record";
import { Thread, type ThreadItem } from "@/components/shared/thread";
import { useToast } from "@/components/ui/toast";
import type { ProjectTab } from "@/content/project-tabs";
import { finalTotal } from "@/content/sample-job";
import { money } from "@/lib/format";

type Side = "crew" | "client";

/* A working copy of the job page and the client link, loaded with the sample job. Nothing here leaves the page. */
export function SampleJob() {
  const [side, setSide] = useState<Side>("client");
  const [tab, setTab] = useState<ProjectTab>("changes");
  const [decision, setDecision] = useState<Decision>("pending");
  const [items, setItems] = useState<ThreadItem[]>(messages);
  const toast = useToast();

  function decide(d: Decision) {
    setDecision(d);
    toast(d === "approved" ? `Approved. Your total is now ${money(finalTotal)}` : "Change declined. Your contractor has been told");
  }

  async function send(body: string) {
    setItems((all) => [...all, { id: `new-${all.length}`, author: "contractor", body, createdAt: new Date(), memberName: company.contractor }]);
    return { ok: true as const, data: undefined };
  }

  return (
    <div className="sample">
      <div className="sample__switch">
        <div className="toggle" role="group" aria-label="Whose screen">
          <button type="button" aria-pressed={side === "client"} onClick={() => setSide("client")}>
            {client.first}&apos;s link
          </button>
          <button type="button" aria-pressed={side === "crew"} onClick={() => setSide("crew")}>
            Your job page
          </button>
        </div>
        {decision === "pending" ? (
          <span>{side === "client" ? "CO-4 is waiting for an answer." : `CO-4 is waiting on ${client.first}. Answer it from the link.`}</span>
        ) : (
          <button type="button" className="link" onClick={() => setDecision("pending")}>
            Start over
          </button>
        )}
      </div>
      <div className="sample__screen real" key={side}>
        {side === "crew" ? (
          <div className="app">
            <AppRail tab={tab} waiting={decision === "pending"} />
            <JobPage tab={tab} onTab={setTab} decision={decision} thread={<Thread items={items} me="contractor" otherName={client.first} send={send} />} />
          </div>
        ) : (
          <div className="client-portal">
            <div className="client">
              <LinkBar />
              <LinkPage decision={decision} onDecide={decide} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
