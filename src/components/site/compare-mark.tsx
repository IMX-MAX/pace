import type { Mark } from "@/content/compare";

/** A dot for yes, words for anything with a catch, and an honest blank when we couldn't confirm it. */
export function CompareMark({ v }: { v: Mark }) {
  if (typeof v === "string") return <>{v}</>;
  if (v === null) return <span className="matrix__unsure">Not confirmed</span>;
  return (
    <>
      <i className="matrix__mark" data-yes={v || undefined} aria-hidden />
      <span className="sr-only">{v ? "Yes" : "No"}</span>
    </>
  );
}
