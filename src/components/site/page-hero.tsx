import { TileWall } from "@/components/art/tile-wall";

type PageHeroProps = {
  title: string;
  lead?: string;
  /** Sits above the title, for a way back. */
  before?: React.ReactNode;
  /** Buttons under the lead. */
  children?: React.ReactNode;
  /** Page content shown in the lit frame. */
  panel?: React.ReactNode;
  /** A picture beside the title, on pages without a panel. */
  art?: React.ReactNode;
};

export function PageHero({ title, lead, before, children, panel, art }: PageHeroProps) {
  return (
    <section className="intro" data-panel={panel ? "" : undefined} data-art={art ? "" : undefined}>
      <div className="wrap">
        {before}
        <h1>{title}</h1>
        {lead ? <p>{lead}</p> : null}
        {children ? <div className="intro__acts">{children}</div> : null}
        {art ? <div className="intro__art">{art}</div> : null}
      </div>
      {panel ? (
        <div className="frame">
          <TileWall wall="frame" />
          <div className="frame__glass">{panel}</div>
        </div>
      ) : null}
    </section>
  );
}
