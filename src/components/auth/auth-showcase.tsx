import { IconBolt, IconCheck, IconCircleCheckFilled, IconLink, IconPhoto } from "@tabler/icons-react";

const PHASES = [
  { name: "Demolition", state: "done" },
  { name: "Electrical rough-in", state: "done" },
  { name: "Drywall", state: "now" },
  { name: "Cabinets & counters", state: "next" },
] as const;

export function AuthShowcase() {
  return (
    <aside className="auth-showcase" aria-hidden>
      <div className="auth-showcase__grid" />
      <div className="auth-showcase__glow" />
      <div className="auth-showcase__inner">
        <div className="auth-showcase__copy">
          <span className="auth-showcase__eyebrow"><IconLink size={14} /> One link per job</span>
          <h2>Every number your client sees traces back to something they approved.</h2>
        </div>

        <div className="auth-stack">
          <div className="auth-tile auth-tile--job">
            <div className="row" style={{ gap: 10 }}>
              <span className="auth-tile__icon"><IconPhoto size={16} /></span>
              <div style={{ minWidth: 0 }}>
                <div className="auth-tile__title">Kitchen refresh</div>
                <div className="auth-tile__sub">Maria Alvarez · 41 Linden Ave</div>
              </div>
              <span className="spacer" />
              <span className="badge badge--good">On schedule</span>
            </div>
            <div className="meter meter--primary"><span style={{ width: "62%" }} /></div>
            <ol className="auth-phases">
              {PHASES.map((p) => (
                <li key={p.name} data-state={p.state}>
                  {p.state === "done" ? <IconCircleCheckFilled size={14} /> : <span className="auth-phases__dot" />}
                  {p.name}
                </li>
              ))}
            </ol>
          </div>

          <div className="auth-tile auth-tile--change">
            <div className="row" style={{ gap: 8 }}>
              <span className="mono auth-tile__sub">CO-3</span>
              <span className="badge badge--good"><IconCheck size={12} /> Approved by Maria</span>
              <span className="spacer" />
              <span className="auth-tile__sub">2m ago</span>
            </div>
            <div className="auth-tile__title">Two extra island outlets</div>
            <div className="row auth-tile__facts">
              <span><b className="num">+$420</b> price</span>
              <span><b>+1 day</b> schedule</span>
            </div>
          </div>

          <div className="auth-tile auth-tile--total">
            <div className="auth-tile__sub">Agreed total</div>
            <div className="auth-ledger">
              <span>Original quote</span><b className="num">$38,900</b>
              <span>Approved changes</span><b className="num">+$1,549</b>
            </div>
            <div className="row" style={{ alignItems: "baseline" }}>
              <span className="auth-tile__big num">$40,449</span>
              <span className="spacer" />
              <span className="auth-tile__sub"><IconBolt size={12} /> Final bill traces to this</span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
