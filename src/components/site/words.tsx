import { type ElementType, Fragment } from "react";

/* Splits a heading into words that rise in one after another (see RevealObserver). */
export function Words({ as: Tag = "h2", text, className = "" }: { as?: ElementType; text: string; className?: string }) {
  return (
    <Tag className={`words ${className}`} aria-label={text}>
      {text.split(/\s+/).map((w, i) => (
        <Fragment key={i}>
          <span className="w" style={{ "--i": i } as React.CSSProperties} aria-hidden>
            {w}
          </span>{" "}
        </Fragment>
      ))}
    </Tag>
  );
}
