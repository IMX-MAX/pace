"use client";

import { type ReactNode, useState } from "react";
import { Segmented } from "@/components/ui/segmented";

export type ProjectTab = "quote" | "schedule" | "photos" | "changes" | "messages";

const OPTIONS: { value: ProjectTab; label: string }[] = [
  { value: "quote", label: "Quote" },
  { value: "schedule", label: "Schedule" },
  { value: "photos", label: "Photos" },
  { value: "changes", label: "Changes" },
  { value: "messages", label: "Messages" },
];

/** All panels render on the server; switching is instant and keeps the URL in sync for sharing. */
export function ProjectTabs({ initial, panels, hide = [] }: { initial: ProjectTab; panels: Record<ProjectTab, ReactNode>; hide?: ProjectTab[] }) {
  const options = OPTIONS.filter((o) => !hide.includes(o.value));
  const [tab, setTab] = useState<ProjectTab>(hide.includes(initial) ? "quote" : initial);
  const [shown, setShown] = useState(initial);
  if (initial !== shown) {
    setShown(initial);
    setTab(initial);
  }

  function change(next: ProjectTab) {
    setTab(next);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    window.history.replaceState(window.history.state, "", url);
  }

  return (
    <div className="stack" style={{ gap: 12 }}>
      <Segmented options={options} value={tab} onChange={change} label="Project sections" className="self-start" />
      {options.map((o) => (
        <div key={o.value} hidden={o.value !== tab} className="tabs-panel">
          {panels[o.value]}
        </div>
      ))}
    </div>
  );
}
