import { DitherScene } from "@/components/art/dither-scene";
import { PageHero } from "./page-hero";

export type LegalSection = { title: string; body: React.ReactNode };

/* A policy: the section names on the left, the reading column beside them. */
export function LegalPage({ title, effective, version, sections }: { title: string; effective: string; version: string; sections: LegalSection[] }) {
  return (
    <>
      <PageHero title={title} lead={`Effective ${effective} · Version ${version}`} art={<DitherScene scene="rooftops" />} />
      <div className="wrap legal">
        {sections.map((s, i) => (
          <section key={s.title}>
            <h2>
              {i + 1}. {s.title}
            </h2>
            <div>{s.body}</div>
          </section>
        ))}
      </div>
    </>
  );
}
