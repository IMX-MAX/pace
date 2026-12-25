"use client";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Segmented } from "@/components/ui/segmented";
import { PROJECT_TABS, type ProjectTab } from "@/content/project-tabs";

/** All panels render on the server; switching is instant. The URL holds the tab, so the rail and shared links agree with it. */
export function ProjectTabs({ panels, hide = [] }: { panels: Record<ProjectTab, ReactNode>; hide?: ProjectTab[] }) {
  const options = PROJECT_TABS.filter((o) => !hide.includes(o.value));
  const asked = useSearchParams().get("tab");
  const tab = options.find((o) => o.value === asked)?.value ?? "quote";

  function change(next: ProjectTab) {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    // Pass null, not history.state: with the router's own state Next treats the call as its own and never updates useSearchParams.
    window.history.replaceState(null, "", url);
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
