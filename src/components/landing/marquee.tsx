import { trades } from "@/content/landing";
import { TradeIcon } from "./trade-icon";

export function Marquee() {
  const items = [...trades, ...trades];
  return (
    <div className="marquee" aria-hidden>
      <div className="marquee__track">
        {items.map(([icon, label], i) => (
          <span key={i}>
            <TradeIcon name={icon} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
