/* The drawings on the guides: what the article is about, in a few marks and a few real words. */

/** Done has a tick, "now" is the one in signal, and an empty state is still to come. */
type State = "done" | "now" | "";

export type Drawing =
  | { kind: "tree"; root: [string, string]; items: [string, string, State][] }
  | { kind: "steps"; items: [string, string, State][] }
  /** A number between 0 and 1 draws a bar. The third value marks the row to look at. */
  | { kind: "panel"; title: string; rows: [string, string | number, boolean?][] }
  | { kind: "bars"; bars: [string, string, number][] }
  | { kind: "voice"; said: string; lines: [string, string][] };

const W = 360;
const H = 220;

function Node({ x, y, state }: { x: number; y: number; state: State }) {
  if (state === "now") return <circle className="ga-ring" cx={x} cy={y} r="7" />;
  return (
    <>
      <circle className="ga-node" cx={x} cy={y} r="10" />
      {state === "done" && <path className="ga-tick" d={`M${x - 4} ${y + 0.5}l3 3 5.5-6.5`} />}
    </>
  );
}

function Tree({ root, items }: Extract<Drawing, { kind: "tree" }>) {
  const gap = items.length > 3 ? 50 : 60;
  const top = H / 2 - ((items.length - 1) * gap) / 2;
  const mid = H / 2 - 12;
  return (
    <>
      {items.map(([label], i) => {
        const y = top + i * gap;
        return <path key={label} className="ga-line" d={`M96 ${mid}C150 ${mid} 132 ${y} 186 ${y}`} />;
      })}
      <circle className="ga-ring" cx="86" cy={mid} r="9" />
      <text className="ga-label" x="97" y={mid + 34} textAnchor="end">{root[0]}</text>
      <text className="ga-note" x="97" y={mid + 50} textAnchor="end">{root[1]}</text>
      {items.map(([label, note, state], i) => {
        const y = top + i * gap;
        return (
          <g key={label}>
            <Node x={196} y={y} state={state} />
            <text className="ga-label" x="216" y={y}>{label}</text>
            <text className="ga-note" x="216" y={y + 15}>{note}</text>
          </g>
        );
      })}
    </>
  );
}

function Steps({ items }: Extract<Drawing, { kind: "steps" }>) {
  return items.map(([label, note, state], i) => {
    const x = 22 + i * 66;
    const y = 18 + i * 66;
    return (
      <g key={label}>
        {i > 0 && <path className="ga-line" d={`M${x - 44} ${y - 14}V${y + 16}a10 10 0 0 0 10 10h34`} />}
        <rect className="ga-card" x={x} y={y} width="184" height="52" rx="12" />
        <Node x={x + 24} y={y + 26} state={state} />
        <text className="ga-label" x={x + 46} y={y + 23}>{label}</text>
        <text className="ga-note" x={x + 46} y={y + 38}>{note}</text>
      </g>
    );
  });
}

function Panel({ title, rows }: Extract<Drawing, { kind: "panel" }>) {
  const tall = 48 + rows.length * 34;
  const top = (H - tall) / 2;
  return (
    <>
      <rect className="ga-card" x="44" y={top} width="272" height={tall} rx="14" />
      <text className="ga-label ga-label--strong" x="62" y={top + 28}>{title}</text>
      {rows.map(([label, value, hot], i) => {
        const y = top + 44 + i * 34;
        return (
          <g key={label}>
            <path className="ga-rule" d={`M62 ${y}h236`} />
            {hot && typeof value === "string" && <circle className="ga-ring" cx="67" cy={y + 17} r="4.5" />}
            <text className="ga-label" x={hot && typeof value === "string" ? 80 : 62} y={y + 21}>{label}</text>
            {typeof value === "number" ? (
              <>
                <rect className="ga-track" x="164" y={y + 14} width="134" height="6" rx="3" />
                <rect className={hot ? "ga-hot" : "ga-fill"} x="164" y={y + 14} width={134 * value} height="6" rx="3" />
              </>
            ) : (
              <text className="ga-note ga-note--ink" x="298" y={y + 21} textAnchor="end">{value}</text>
            )}
          </g>
        );
      })}
    </>
  );
}

function Bars({ bars }: Extract<Drawing, { kind: "bars" }>) {
  const wide = 74;
  const floor = 172;
  return (
    <>
      <path className="ga-line" d={`M36 ${floor}H${W - 36}`} />
      {bars.map(([label, share, h], i) => {
        const x = 50 + i * 93;
        const tall = h * 150;
        return (
          <g key={label}>
            <rect className={i === bars.length - 1 ? "ga-hot" : "ga-card"} x={x} y={floor - tall} width={wide} height={tall} rx="10" />
            <text className={`ga-label ga-label--strong${i === bars.length - 1 ? " ga-label--on" : ""}`} x={x + wide / 2} y={floor - tall + 24} textAnchor="middle">{share}</text>
            <text className="ga-note" x={x + wide / 2} y={floor + 20} textAnchor="middle">{label}</text>
          </g>
        );
      })}
    </>
  );
}

const WAVE = [6, 12, 20, 9, 16, 24, 11, 7, 18, 13, 8, 15, 22, 10, 17, 6, 12, 19, 9, 14, 7, 11, 5];

function Voice({ said, lines }: Extract<Drawing, { kind: "voice" }>) {
  return (
    <>
      <circle className="ga-hot" cx="60" cy="38" r="15" />
      <path className="ga-mic" d="M60 30v8M55.5 37.5a4.5 4.5 0 0 0 9 0M60 42v4" />
      {WAVE.map((h, i) => (
        <rect key={i} className="ga-fill" x={88 + i * 9.4} y={38 - h / 2} width="3.5" height={h} rx="1.75" />
      ))}
      <text className="ga-note" x="44" y="76">{`\u201c${said}\u201d`}</text>
      <rect className="ga-card" x="44" y="92" width="272" height={lines.length * 34 + 8} rx="14" />
      {lines.map(([label, price], i) => {
        const y = 96 + i * 34;
        return (
          <g key={label}>
            {i > 0 && <path className="ga-rule" d={`M62 ${y}h236`} />}
            <text className="ga-label" x="62" y={y + 21}>{label}</text>
            <text className="ga-note ga-note--ink" x="298" y={y + 21} textAnchor="end">{price}</text>
          </g>
        );
      })}
    </>
  );
}

function Draw({ art }: { art: Drawing }) {
  switch (art.kind) {
    case "tree": return <Tree {...art} />;
    case "steps": return <Steps {...art} />;
    case "panel": return <Panel {...art} />;
    case "bars": return <Bars {...art} />;
    case "voice": return <Voice {...art} />;
  }
}

export function GuideArt({ art }: { art: Drawing }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="guide-art" aria-hidden>
      <Draw art={art} />
    </svg>
  );
}
