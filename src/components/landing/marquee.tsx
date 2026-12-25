const items = ["Quotes", "Approvals", "Photos", "Receipts", "Change orders", "Final bills"];

export function Marquee() {
  const row = [...items, ...items];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee__track">
        {row.map((label, i) => (
          <span key={`${label}-${i}`}>{label}</span>
        ))}
      </div>
    </div>
  );
}
