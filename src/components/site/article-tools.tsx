"use client";

import { useState } from "react";
import { useTimers } from "@/hooks/use-timers";
import { IconCheck, IconCopy } from "@/lib/icons";

/** Wording to take away, with a button that copies it. */
export function CopyBlock({ title, text }: { title: string; text: string }) {
  const [said, setSaid] = useState<"Copy" | "Copied" | "Select it to copy">("Copy");
  const { later, clearAll } = useTimers();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setSaid("Copied");
    } catch {
      setSaid("Select it to copy");
    }
    clearAll();
    later(() => setSaid("Copy"), 2000);
  };
  return (
    <figure className="takeaway">
      <figcaption>
        <b>{title}</b>
        <button type="button" className="action action--quiet action--small" onClick={copy}>
          {said === "Copied" ? <IconCheck size={16} aria-hidden /> : <IconCopy size={16} aria-hidden />}
          <span aria-live="polite">{said}</span>
        </button>
      </figcaption>
      <div>{text}</div>
    </figure>
  );
}

/** Boxes to tick while you read. Nothing is saved. */
export function TickList({ items }: { items: string[] }) {
  return (
    <ul className="ticks">
      {items.map((item) => (
        <li key={item}>
          <label>
            <input type="checkbox" />
            <i aria-hidden />
            <span>{item}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
