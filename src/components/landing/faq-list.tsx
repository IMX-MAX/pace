"use client";

import { useEffect, useId, useState } from "react";
import type { Faq } from "@/content/faq";

/** Said when a question opens, so every other list on the page closes its own. */
const OPENED = "pace:faq";

export function FaqList({ items, openFirst = true }: { items: Faq[]; openFirst?: boolean }) {
  const id = useId();
  const [open, setOpen] = useState(openFirst ? 0 : -1);

  useEffect(() => {
    const close = (e: Event) => (e as CustomEvent<string>).detail !== id && setOpen(-1);
    window.addEventListener(OPENED, close);
    return () => window.removeEventListener(OPENED, close);
  }, [id]);

  function toggle(i: number) {
    setOpen(open === i ? -1 : i);
    window.dispatchEvent(new CustomEvent(OPENED, { detail: id }));
  }

  return (
    <div className="answers">
      {items.map((f, i) => (
        <div className="qa" key={f.q} data-open={open === i || undefined}>
          <h3>
            <button type="button" className="qa__q" id={`${id}q${i}`} aria-expanded={open === i} aria-controls={`${id}a${i}`} onClick={() => toggle(i)}>
              {f.q}
            </button>
          </h3>
          <div className="qa__a" id={`${id}a${i}`} role="region" aria-labelledby={`${id}q${i}`}>
            <div>
              <p>{f.a}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
