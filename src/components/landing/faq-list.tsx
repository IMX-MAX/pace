import type { Faq } from "@/content/faq";

export function FaqList({ items, openFirst = true }: { items: Faq[]; openFirst?: boolean }) {
  return (
    <div className="answers">
      {items.map((f, i) => (
        <details key={f.q} open={openFirst && i === 0}>
          <summary>{f.q}</summary>
          <p>{f.a}</p>
        </details>
      ))}
    </div>
  );
}
