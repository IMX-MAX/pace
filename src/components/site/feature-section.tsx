import Link from "next/link";
import { IconCheck } from "@/lib/icons";
import type { Feature } from "@/content/product";
import { Words } from "./words";

export function FeatureSection({ feature, flip, children }: { feature: Feature; flip?: boolean; children?: React.ReactNode }) {
  return (
    <section className="feat" id={feature.id}>
      <div className="wrap">
        <div className={`feat__grid${children ? " feat__grid--demo" : ""}${flip ? " feat__grid--flip" : ""}`}>
          <div className="feat__copy">
            <Words as="h2" text={feature.title} />
            <p>{feature.lead}</p>
            {feature.more ? (
              <Link className="link feat__more" href={feature.more.href}>
                {feature.more.label}
              </Link>
            ) : null}
          </div>
          <ul className="feat__points" data-reveal>
            {feature.points.map((p) => (
              <li key={p.title}>
                <span className="feat__check"><IconCheck className="ti" size={14} aria-hidden /></span>
                <div><b>{p.title}</b><span>{p.body}</span></div>
              </li>
            ))}
          </ul>
        </div>
        {children ? <div className="feat__demo">{children}</div> : null}
      </div>
    </section>
  );
}
