"use client";

import { useEffect, useState } from "react";

/** The article's headings. The one being read is marked. */
export function OnThisPage({ headings }: { headings: { id: string; label: string }[] }) {
  const [here, setHere] = useState<string | undefined>(headings[0]?.id);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const line = window.innerHeight * 0.3;
      const passed = headings.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) <= line);
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setHere((atEnd ? headings.at(-1) : (passed.at(-1) ?? headings[0]))?.id);
    };
    const onScroll = () => (frame ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [headings]);

  return (
    <nav className="onpage" aria-label="On this page">
      <p className="mono">On this page</p>
      {headings.map((h) => (
        <a key={h.id} href={`#${h.id}`} aria-current={here === h.id ? "location" : undefined}>
          {h.label}
        </a>
      ))}
    </nav>
  );
}
