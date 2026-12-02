import { IconPlus } from "@tabler/icons-react";
import type { Faq } from "@/content/faq";

export function FaqList({ items, openFirst = true }: { items: Faq[]; openFirst?: boolean }) {
  return (
    <div className="faq" data-reveal>
      {items.map((f, i) => (
        <details key={f.q} open={openFirst && i === 0}>
          <summary>
            {f.q}
            <IconPlus className="ti" size={16} aria-hidden />
          </summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
