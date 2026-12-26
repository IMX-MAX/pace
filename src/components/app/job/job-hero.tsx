import { InfoTip } from "@/components/ui/info-tip";
import Link from "next/link";
import type { ReactNode } from "react";
import { DitherScene } from "@/components/art/dither-scene";
import type { SceneName } from "@/components/art/scenes";
import type { JobArt } from "@/lib/job-art";

export type Fact = { label: string; value: ReactNode; note: ReactNode; bar?: number; tone?: "good" | "wait" | "danger"; href?: string; lock?: ReactNode };

type JobHeroProps = { scene: SceneName | JobArt; icon: ReactNode; title: ReactNode; sub: ReactNode; tools?: ReactNode; badges?: ReactNode; facts: Fact[] };

/** The top of a job: what it is, then the numbers that matter. Each number opens the tab behind it. */
export function JobHero({ scene, icon, title, sub, tools, badges, facts }: JobHeroProps) {
  return (
    <header className={`job-hero rise ${typeof scene === "string" ? "" : "job-hero--own"}`}>
      <div className="lead-art" aria-hidden>
        <DitherScene scene={scene} />
      </div>
      <div className="lead-in">
        <div className="job-hero__head">
          {icon}
          <div className="job-hero__text">
            {title}
            <p>{sub}</p>
          </div>
        </div>
        <div className="job-hero__tools">
          {tools}
          {badges}
        </div>
        <div className="facts">
          {facts.map((f) => {
            const body = (
              <>
                <span className="facts__label">
                  {f.label}
                  {f.lock}
                </span>
                <b className="facts__value num">{f.value}</b>
                {f.bar !== undefined && (
                  <span className="facts__bar" aria-hidden>
                    <i style={{ width: `${Math.min(100, Math.max(0, f.bar))}%` }} />
                  </span>
                )}
                <span className="facts__note">{f.note}</span>
              </>
            );
            return f.href ? (
              <Link key={f.label} className="facts__cell" data-tone={f.tone} href={f.href} replace scroll={false}>
                {body}
              </Link>
            ) : (
              <div key={f.label} className="facts__cell" data-tone={f.tone}>
                {body}
              </div>
            );
          })}
        </div>
      </div>
    </header>
  );
}

/** The opening of a list page: its name beside a drawing. `sub` is for facts; anything that explains goes in `info`. */
export function PageLead({ title, sub, info, scene, children }: { title: ReactNode; sub?: ReactNode; info?: ReactNode; scene: SceneName; children?: ReactNode }) {
  return (
    <header className="page-lead rise">
      <div className="lead-art" aria-hidden>
        <DitherScene scene={scene} />
      </div>
      <div className="lead-in">
        <div className="with-tip">
          <h1>{title}</h1>
          {info && <InfoTip>{info}</InfoTip>}
        </div>
        {sub && <p>{sub}</p>}
        {children}
      </div>
    </header>
  );
}
