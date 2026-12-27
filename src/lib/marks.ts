/** Drawing on a photo. Everything is measured on a canvas 1000 wide, so it lands in the same spot at any size. */
export const MARK_COLORS = ["#ff391a", "#ffd21f", "#38bdf8", "#ffffff"] as const;
export type MarkColor = (typeof MARK_COLORS)[number];

export type Mark =
  | { kind: "circle"; x: number; y: number; rx: number; ry: number; color: MarkColor }
  | { kind: "arrow"; from: [number, number]; to: [number, number]; color: MarkColor }
  | { kind: "pen"; points: number[]; color: MarkColor }
  | { kind: "note"; x: number; y: number; text: string; color: MarkColor };

/** `height` is the photo's own shape on that canvas, so the drawing can be cropped the way the photo is. */
export type Marks = { height: number; items: Mark[] };

export const MARK_WIDTH = 1000;
export const MAX_MARKS = 60;
export const MAX_NOTE = 80;
const MAX_POINTS = 800;

/** Where a note's box starts: where it was put, or further left if it would run off the photo. */
export const noteLeft = (x: number, width: number) => Math.max(0, Math.min(x, MARK_WIDTH - width));

/** Dark writing on light colours, white on the red. */
export const inkOn = (color: MarkColor) => (color === "#ff391a" ? "#ffffff" : "#191918");

/** Reads a drawing sent by a browser, keeping only what we know how to draw. Null means it isn't one. */
export function readMarks(input: unknown): Marks | null {
  if (!input || typeof input !== "object") return null;
  const { height, items } = input as { height?: unknown; items?: unknown };
  if (typeof height !== "number" || !(height >= 100 && height <= 10_000) || !Array.isArray(items) || items.length > MAX_MARKS) return null;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(Math.max(-500, Math.min(10_500, v)) * 10) / 10 : null);
  const out: Mark[] = [];
  for (const raw of items as Record<string, unknown>[]) {
    const color = MARK_COLORS.find((c) => c === raw?.color);
    if (!color) return null;
    if (raw.kind === "circle") {
      const [x, y, rx, ry] = [n(raw.x), n(raw.y), n(raw.rx), n(raw.ry)];
      if (x === null || y === null || rx === null || ry === null || rx < 0 || ry < 0) return null;
      out.push({ kind: "circle", x, y, rx, ry, color });
    } else if (raw.kind === "arrow") {
      const pair = (v: unknown): [number, number] | null => {
        const [a, b] = Array.isArray(v) ? [n(v[0]), n(v[1])] : [null, null];
        return a === null || b === null ? null : [a, b];
      };
      const [from, to] = [pair(raw.from), pair(raw.to)];
      if (!from || !to) return null;
      out.push({ kind: "arrow", from, to, color });
    } else if (raw.kind === "pen") {
      if (!Array.isArray(raw.points) || raw.points.length < 4 || raw.points.length > MAX_POINTS || raw.points.length % 2) return null;
      const points = raw.points.map(n);
      if (points.some((v) => v === null)) return null;
      out.push({ kind: "pen", points: points as number[], color });
    } else if (raw.kind === "note") {
      const [x, y] = [n(raw.x), n(raw.y)];
      const text = typeof raw.text === "string" ? raw.text.replace(/\s+/g, " ").trim() : "";
      if (x === null || y === null || !text || text.length > MAX_NOTE) return null;
      out.push({ kind: "note", x, y, text, color });
    } else return null;
  }
  return { height: Math.round(height), items: out };
}

/** The arrow's line and its head. */
export function arrowPath([x1, y1]: [number, number], [x2, y2]: [number, number]) {
  const at = Math.atan2(y2 - y1, x2 - x1);
  const size = Math.min(46, Math.max(20, Math.hypot(x2 - x1, y2 - y1) * 0.35));
  const wing = (turn: number) => `${(x2 - size * Math.cos(at + turn)).toFixed(1)} ${(y2 - size * Math.sin(at + turn)).toFixed(1)}`;
  return `M${x1} ${y1}L${x2} ${y2}M${wing(0.55)}L${x2} ${y2}L${wing(-0.55)}`;
}

/** A freehand line, rounded off between the points it was drawn through. */
export function penPath(p: number[]) {
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) d += `Q${p[i]} ${p[i + 1]} ${((p[i] + p[i + 2]) / 2).toFixed(1)} ${((p[i + 1] + p[i + 3]) / 2).toFixed(1)}`;
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

/** The same drawing onto a canvas, for saving a copy of the photo with it on. */
export function paintMarks(ctx: CanvasRenderingContext2D, marks: Marks) {
  ctx.lineCap = ctx.lineJoin = "round";
  for (const m of marks.items) {
    if (m.kind === "note") {
      ctx.font = `500 30px ${getComputedStyle(document.body).fontFamily}`;
      const room = MARK_WIDTH - 32;
      const lines: string[] = [];
      for (const word of m.text.split(" ")) {
        const last = lines.at(-1);
        if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= room) lines[lines.length - 1] = `${last} ${word}`;
        else lines.push(word);
      }
      const wide = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 32;
      const left = noteLeft(m.x, wide);
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.roundRect(left, m.y, wide, lines.length * 38 + 16, 10);
      ctx.fill();
      ctx.fillStyle = inkOn(m.color);
      ctx.textBaseline = "middle";
      lines.forEach((l, i) => ctx.fillText(l, left + 16, m.y + 8 + 38 * (i + 0.5) + 1));
      continue;
    }
    const path = new Path2D();
    if (m.kind === "circle") path.ellipse(m.x, m.y, m.rx, m.ry, 0, 0, Math.PI * 2);
    else path.addPath(new Path2D(m.kind === "arrow" ? arrowPath(m.from, m.to) : penPath(m.points)));
    ctx.strokeStyle = "rgb(0 0 0 / 0.35)";
    ctx.lineWidth = 11;
    ctx.stroke(path);
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 7;
    ctx.stroke(path);
  }
}
