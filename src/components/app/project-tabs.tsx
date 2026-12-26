"use client";

import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { Segmented } from "@/components/ui/segmented";
import { DEFAULT_TAB, PROJECT_TABS, type ProjectTab } from "@/content/project-tabs";

/** All panels render on the server; switching is instant. The URL holds the tab, so the rail and shared links agree with it. */
export function ProjectTabs({ panels, hide = [] }: { panels: Record<ProjectTab, ReactNode>; hide?: ProjectTab[] }) {
  const options = PROJECT_TABS.filter((o) => !hide.includes(o.value));
  const asked = useSearchParams().get("tab");
  const tab = options.find((o) => o.value === asked)?.value ?? DEFAULT_TAB;

  // On a phone the strip scrolls, so bring the open tab into it.
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current;
    const on = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (el && on) el.scrollTo({ left: on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [tab]);

  function change(next: ProjectTab) {
    const url = new URL(window.location.href);
    url.searchParams.set("tab", next);
    // Pass null, not history.state: with the router's own state Next treats the call as its own and never updates useSearchParams.
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="job-body">
      <div ref={strip} className="jobtabs">
        <Segmented options={options} value={tab} onChange={change} label="Project sections" />
      </div>
      {options.map((o) => (
        <div key={o.value} hidden={o.value !== tab} className="tabs-panel">
          {panels[o.value]}
        </div>
      ))}
    </div>
  );
}
