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

function Mic() {
  const bars = [20, 44, 28, 56, 36, 48, 22];
  return (
    <>
      <rect className="ga-card" x="38" y="34" width="96" height="100" rx="8" />
      {bars.map((h, i) => (
        <rect
          key={i}
          className={i === 3 ? "ga-hot" : "ga-text"}
          x={52 + i * 11}
          y={84 - h / 2}
          width="5"
          height={h}
          rx="2.5"
        />
      ))}
      <path className="ga-line" d="M134 84h26" />
      <rect className="ga-card" x="160" y="34" width="122" height="30" rx="6" />
      <path className="ga-text ga-text--strong" d="M174 49h58" />
      <path className="ga-text" d="M244 49h24" />
      <rect className="ga-card" x="160" y="70" width="122" height="30" rx="6" />
      <path className="ga-text ga-text--strong" d="M174 85h46" />
      <path className="ga-text" d="M240 85h28" />
      <rect className="ga-hot" x="160" y="106" width="122" height="28" rx="6" />
      {tick(174, 120)}
      <path className="ga-tick" d="M198 120h62" />
    </>
  );
}

function Assist() {
  return (
    <>
      <rect className="ga-card" x="42" y="22" width="144" height="34" rx="8" />
      <path className="ga-text" d="M58 39h98" />
      <rect className="ga-card" x="88" y="68" width="190" height="78" rx="8" />
      <path className="ga-text ga-text--strong" d="M106 90h84" />
      <path className="ga-line" d="M106 106h154" />
      <rect className="ga-hot" x="106" y="116" width="76" height="18" rx="5" />
      <rect className="ga-line" x="190" y="116" width="60" height="18" rx="5" />
      <circle className="ga-hot" cx="62" cy="107" r="10" />
      {tick(55, 107)}
    </>
  );
}

function Receipt() {
  return (
    <>
      <path className="ga-line" d="M56 36V20h18M246 20h18v16M56 132v16h18M246 148h18v-16" />
      <rect className="ga-card" x="96" y="24" width="128" height="120" rx="6" />
      <path className="ga-text ga-text--strong" d="M114 48h56" />
      <path className="ga-text" d="M114 68h90M114 84h72M114 100h82" />
      <path className="ga-line" d="M74 92h172" />
      <rect className="ga-hot" x="114" y="114" width="92" height="16" rx="4" />
      <path className="ga-tick" d="M126 122h40" />
    </>
  );
}

const bySlug: Record<string, () => React.ReactNode> = {
  "how-to-price-change-orders": Tree,
  "talk-through-a-quote": Mic,
  "pace-job-assistant": Assist,
  "scan-receipts-into-job-costs": Receipt,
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
