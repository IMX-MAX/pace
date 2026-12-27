/* A signature is a line drawn in a 600 by 200 box, stored as an SVG path of whole numbers. */

export const PAD = { width: 600, height: 200 };
export const MAX_PATH = 14_000;

export type Point = [x: number, y: number];

/** What the client had in front of them when they signed. */
export type SignedDocument =
  | {
      kind: "quote";
      number: string;
      sections: { title: string; totalCents: number; items: { description: string; quantity: string; unit: string | null; unitPriceCents: number }[] }[];
      subtotalCents: number;
      taxRateBps: number;
      taxCents: number;
      totalCents: number;
      payments: { label: string; amountCents: number }[];
      terms: string | null;
    }
  | { kind: "change"; number: number; title: string; description: string | null; amountCents: number; scheduleDays: number; agreedBeforeCents: number; agreedAfterCents: number };

/** What the browser sends: a name, and a drawn line unless they typed it instead. */
export type SignatureInput = { name: string; path: string | null };

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));

export const strokesToPath = (strokes: Point[][]) =>
  strokes
    .filter((s) => s.length)
    .map((s) => s.map(([x, y], i) => `${i ? "L" : "M"}${clamp(x, PAD.width)} ${clamp(y, PAD.height)}`).join(""))
    .join("");

const SHAPE = /^(?:M\d{1,3} \d{1,3}(?:L\d{1,3} \d{1,3})*)+$/;

/** True for a path this app drew that covers enough of the box to be a signature, not a stray tap. */
export function isSignaturePath(path: unknown): path is string {
  if (typeof path !== "string" || path.length > MAX_PATH || !SHAPE.test(path)) return false;
  const points = pathToStrokes(path).flat();
  const spread = (i: 0 | 1) => Math.max(...points.map((p) => p[i])) - Math.min(...points.map((p) => p[i]));
  return points.length >= 6 && spread(0) + spread(1) >= 60;
}

export const pathToStrokes = (path: string): Point[][] =>
  path
    .split("M")
    .filter(Boolean)
    .map((s) => s.split("L").map((p) => p.split(" ").map(Number) as Point));

/** Rounds the corners between points, so a quick signature doesn't look like a polygon. */
export function smooth(path: string): string {
  return pathToStrokes(path)
    .map((s) => {
      if (s.length < 3) return `M${s[0].join(" ")}L${(s[1] ?? s[0]).join(" ")}`;
      let d = `M${s[0].join(" ")}`;
      for (let i = 1; i < s.length - 1; i++) d += `Q${s[i].join(" ")} ${(s[i][0] + s[i + 1][0]) / 2} ${(s[i][1] + s[i + 1][1]) / 2}`;
      return `${d}L${s.at(-1)!.join(" ")}`;
    })
    .join("");
}
