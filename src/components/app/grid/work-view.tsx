"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { PageLead } from "@/components/app/job/job-hero";
import type { SceneName } from "@/components/art/scenes";
import type { Icon } from "@/lib/icons";

export type Lead = { scene: SceneName; info: string };
type WorkViewProps = { icon: Icon; title: string; lead: Lead; count: string; views?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string; /** The least room the records need, in pixels. */ needs?: number };

/** A working page: its drawing and name, one slim bar of controls that stays put, then the records edge to edge. */
export function WorkView({ icon: I, title, lead, count, views, tools, children, className = "", needs = 0 }: WorkViewProps) {
  const scroll = useRef<HTMLDivElement>(null);
  // A wide table scrolls sideways under the banner and the bar, so both need the width of the window onto it.
  useEffect(() => {
    const el = scroll.current;
    if (!el) return;
    const watch = new ResizeObserver(() => el.style.setProperty("--view", `${el.clientWidth}px`));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return (
    <div className="work">
      <div ref={scroll} className={`main__scroll work__scroll ${className}`}>
        <div className="work__sheet" style={{ width: `max(100%, ${needs}px)` }}>
          <div className="work__lead">
            <PageLead scene={lead.scene} title={title} info={lead.info} />
          </div>
          <div className="work__head">
            {views}
            <span className="work__count num">
              {!views && <I className="ti" size={16} aria-hidden />}
              {count}
            </span>
            <span className="spacer" />
            {tools}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export type ViewTab<T extends string> = { value: T; label: string; icon: Icon };

/** Table, timeline: the same records, seen another way. */
export function ViewTabs<T extends string>({ tabs, value, onChange }: { tabs: ViewTab<T>[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="work__views" role="group" aria-label="View">
      {tabs.map(({ value: v, label, icon: I }) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          <I className="ti" size={15} aria-hidden />
          {label}
        </button>
      ))}
    </div>
  );
}
