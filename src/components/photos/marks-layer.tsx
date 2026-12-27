import { arrowPath, inkOn, type Mark, MARK_WIDTH, type Marks, noteLeft, penPath } from "@/lib/marks";

function Shape({ mark: m }: { mark: Mark }) {
  if (m.kind === "note") {
    // The server can't measure words, so this allows a little more than most letters need.
    const left = noteLeft(m.x, m.text.length * 15.5 + 34);
    return (
      <foreignObject x={left} y={m.y} width={MARK_WIDTH - left} height={420} className="marks__note">
        <span style={{ background: m.color, color: inkOn(m.color) }}>{m.text}</span>
      </foreignObject>
    );
  }
  const d = m.kind === "arrow" ? arrowPath(m.from, m.to) : m.kind === "pen" ? penPath(m.points) : null;
  const line = (stroke: string, width: number) =>
    m.kind === "circle" ? <ellipse cx={m.x} cy={m.y} rx={m.rx} ry={m.ry} stroke={stroke} strokeWidth={width} /> : <path d={d!} stroke={stroke} strokeWidth={width} />;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {line("rgb(0 0 0 / 0.35)", 11)}
      {line(m.color, 7)}
    </g>
  );
}

/** The drawing over a photo. `fit` has to match how the photo itself fills its box. */
export function MarksLayer({ marks, fit = "cover" }: { marks: Marks; fit?: "cover" | "contain" }) {
  return (
    <svg className="marks" viewBox={`0 0 ${MARK_WIDTH} ${marks.height}`} preserveAspectRatio={`xMidYMid ${fit === "cover" ? "slice" : "meet"}`} aria-hidden>
      {marks.items.map((m, i) => <Shape key={i} mark={m} />)}
    </svg>
  );
}

/** A small photo with its drawing, for logs and pages. */
export function Shot({ src, alt, marks }: { src: string; alt: string; marks?: Marks | null }) {
  return (
    <span className="snap">
      {/* eslint-disable-next-line @next/next/no-img-element -- bytes come from our own access-checked route */}
      <img src={src} alt={alt} loading="lazy" />
      {marks && <MarksLayer marks={marks} />}
    </span>
  );
}
