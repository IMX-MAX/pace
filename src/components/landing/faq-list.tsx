import { IconPlus } from "@/lib/icons";
import type { Faq } from "@/content/faq";

export function FaqList({ items, openFirst = true }: { items: Faq[]; openFirst?: boolean }) {
  return (
    <div className="faq" data-reveal>
      {items.map((f, i) => (
        <details key={f.q} open={openFirst && i === 0}>
          <summary>
            <span className="faq__n">{String(i + 1).padStart(2, "0")}</span>
            {f.q}
            <IconPlus className="ti" size={16} aria-hidden />
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
