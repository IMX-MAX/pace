import type { ReactNode } from "react";
import type { Icon } from "@/lib/icons";

type WorkViewProps = { icon: Icon; title: string; count?: number; views?: ReactNode; tools?: ReactNode; children: ReactNode; className?: string };

/** A full-window working page: one slim bar of controls, then the records edge to edge. */
export function WorkView({ icon: I, title, count, views, tools, children, className = "" }: WorkViewProps) {
  return (
    <div className="work">
      <header className="work__head">
        <h1 className="work__title">
          <I className="ti" size={18} aria-hidden />
          {title}
          {count !== undefined && <span className="work__count num">{count}</span>}
        </h1>
        {views}
        <span className="spacer" />
        {tools}
      </header>
      <div className={`main__scroll work__scroll ${className}`}>{children}</div>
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
