/* Small diagrams for the resource cards: what the article is about, drawn in a few marks. */

const tick = (x: number, y: number) => <path d={`M${x} ${y}l5 5 10-11`} className="ga-tick" />;

function Tree() {
  const rows = [34, 84, 134];
  return (
    <>
      {rows.map((y) => (
        <path key={y} className="ga-line" d={`M74 84 C 116 84 104 ${y} 146 ${y}`} />
      ))}
      <rect className="ga-hot" x="38" y="66" width="36" height="36" rx="6" />
      <path className="ga-tick" d="M48 84h16M56 76v16" />
      {rows.map((y, i) => (
        <g key={y}>
          <rect className="ga-card" x="146" y={y - 17} width="136" height="34" rx="6" />
          {i < 2 ? tick(158, y) : <circle className="ga-line" cx="166" cy={y} r="6" />}
          <path className="ga-text" d={`M186 ${y}h${70 - i * 14}`} />
        </g>
      ))}
    </>
  );
}

function Ticks() {
  return [30, 66, 102, 138].map((y, i) => (
    <g key={y}>
      <rect className="ga-card" x="54" y={y - 14} width="212" height="28" rx="6" />
      {i < 3 ? tick(66, y) : <circle className="ga-hot" cx="74" cy={y} r="6" />}
      <path className="ga-text" d={`M94 ${y}h${[120, 92, 136, 74][i]}`} />
    </g>
  ));
}

function Form() {
  return (
    <>
      <rect className="ga-card" x="70" y="14" width="180" height="140" rx="8" />
      <path className="ga-text ga-text--strong" d="M88 38h74" />
      <path className="ga-text" d="M88 60h118M88 78h96" />
      <path className="ga-line" d="M88 98h144" />
      <path className="ga-text ga-text--strong" d="M194 114h38" />
      <path className="ga-text" d="M88 114h50" />
      <rect className="ga-hot" x="88" y="126" width="78" height="16" rx="4" />
      <rect className="ga-line" x="174" y="126" width="58" height="16" rx="4" />
    </>
  );
}

function Split() {
  return (
    <>
      <path className="ga-line" d="M40 134h240" />
      {[[56, 44], [128, 62], [200, 92]].map(([x, h], i) => (
        <g key={x}>
          <rect className={i === 2 ? "ga-hot" : "ga-card"} x={x} y={134 - h} width="60" height={h} rx="5" />
          {tick(x + 22, 134 - h / 2)}
          <path className="ga-text" d={`M${x + 12} 150h36`} />
        </g>
      ))}
    </>
  );
}

function Thread() {
  return (
    <>
      <rect className="ga-card" x="44" y="18" width="160" height="38" rx="8" />
      <path className="ga-text" d="M60 37h112" />
      <rect className="ga-card" x="44" y="64" width="126" height="38" rx="8" />
      <path className="ga-text" d="M60 83h78" />
      <rect className="ga-hot" x="170" y="112" width="106" height="38" rx="8" />
      {tick(186, 131)}
      <path className="ga-tick" d="M212 131h46" />
    </>
  );
}

const bySlug: Record<string, () => React.ReactNode> = {
  "how-to-price-change-orders": Tree,
  "client-communication-playbook": Thread,
  "change-order-template": Form,
  "quote-checklist": Ticks,
  "final-walkthrough-checklist": Ticks,
  "deposit-and-payment-schedule-template": Split,
};

export function GuideArt({ slug }: { slug: string }) {
  const Drawing = bySlug[slug] ?? Ticks;
  return (
    <svg viewBox="0 0 320 168" className="guide-art" aria-hidden>
      <Drawing />
    </svg>
  );
}
