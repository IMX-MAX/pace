import { recordWord } from "./art/record-word";

/* The brand kit's one pixel word, as vectors: ink running into signal. */
export function RecordWord() {
  return (
    <span className="recordword">
      <span className="sr-only">record.</span>
      <svg viewBox="0 0 131 33" aria-hidden shapeRendering="crispEdges">
        <defs>
          <linearGradient id="record-ink" x1="0" x2="131" y1="0" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="var(--mk-ink)" />
            <stop offset="0.3" stopColor="color-mix(in srgb, var(--mk-ink) 82%, #ff391a)" />
            <stop offset="0.6" stopColor="color-mix(in srgb, var(--mk-ink) 54%, #ff391a)" />
            <stop offset="1" stopColor="#ff391a" />
          </linearGradient>
        </defs>
        <path d={recordWord} fill="url(#record-ink)" />
      </svg>
    </span>
  );
}
