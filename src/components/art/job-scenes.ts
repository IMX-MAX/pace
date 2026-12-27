/* The pieces a job's banner is composed from. Same rules as scenes.ts: black is dense, white is empty
   paper, and every measure comes from one unit so nothing loses its proportions. Each piece stands on
   the ground at (x, g), is `wide` units across, and u is the unit in cells. */

import type { ArtItem, JobArt } from "@/lib/job-art";
import { type Ctx, crane, framing, hills, house, ink, line, paper, pick, shape, sky, tree } from "./scenes";

type Draw = (c: Ctx, x: number, g: number, u: number, t: number, seed: number) => void;
type Piece = { wide: number; draw: Draw };

const box = (c: Ctx, a: number, x: number, y: number, w: number, h: number) => {
  c.fillStyle = ink(a);
  c.fillRect(x, y, w, h);
};
const blank = (c: Ctx, a: number, x: number, y: number, w: number, h: number) => {
  c.fillStyle = paper(a);
  c.fillRect(x, y, w, h);
};
const edge = (c: Ctx, a: number, u: number, x: number, y: number, w: number, h: number) => {
  c.strokeStyle = ink(a);
  c.lineWidth = Math.max(1, u * 0.008);
  c.strokeRect(x, y, w, h);
};
const dot = (c: Ctx, fill: string, x: number, y: number, rx: number, ry = rx) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
  c.fill();
};
/** A solid block: face, lit top edge and shaded side. */
const block = (c: Ctx, u: number, a: number, x: number, y: number, w: number, h: number) => {
  box(c, a, x, y, w, h);
  box(c, a + 0.2, x + w - u * 0.018, y, u * 0.018, h);
  blank(c, 0.55, x, y, w, u * 0.012);
  edge(c, 0.62, u, x, y, w, h);
};
const pane = (c: Ctx, u: number, x: number, y: number, w: number, h: number) => {
  box(c, 0.5, x - u * 0.012, y - u * 0.012, w + u * 0.024, h + u * 0.024);
  blank(c, 0.88, x, y, w, h);
  shape(c, ink(0.1), [[x, y + h], [x + w, y + h * 0.35], [x + w, y + h]]);
  line(c, 0.5, Math.max(1, u * 0.009), [[x + w / 2, y], [x + w / 2, y + h]]);
  line(c, 0.5, Math.max(1, u * 0.009), [[x, y + h / 2], [x + w, y + h / 2]]);
  box(c, 0.62, x - u * 0.03, y + h + u * 0.012, w + u * 0.06, u * 0.022);
};

/** Cabinet doors and drawer fronts across a run. */
const fronts = (c: Ctx, u: number, x: number, y: number, w: number, h: number, n: number) => {
  for (let i = 0; i < n; i++) {
    const dx = x + (w * i) / n;
    edge(c, 0.55, u, dx + u * 0.012, y + u * 0.012, w / n - u * 0.024, h - u * 0.024);
    box(c, 0.8, dx + (i % 2 ? u * 0.03 : w / n - u * 0.045), y + h * 0.3, u * 0.012, h * 0.3);
  }
};

const counter = (c: Ctx, u: number, x: number, g: number, w: number, doors: number) => {
  block(c, u, 0.3, x, g - u * 0.22, w, u * 0.22);
  fronts(c, u, x, g - u * 0.19, w, u * 0.19, doors);
  box(c, 0.72, x - u * 0.012, g - u * 0.248, w + u * 0.024, u * 0.03);
};

/** A fitted wall of cabinets, with a gap above the counter for the backsplash. */
const PIECES: Record<ArtItem, Piece> = {
  cabinets: {
    wide: 0.56,
    draw(c, x, g, u) {
      for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) edge(c, 0.18, u, x + u * 0.047 * i, g - u * (0.25 + 0.035 * (r + 1)), u * 0.047, u * 0.035);
      counter(c, u, x, g, u * 0.56, 4);
      block(c, u, 0.24, x, g - u * 0.62, u * 0.56, u * 0.22);
      fronts(c, u, x, g - u * 0.62, u * 0.56, u * 0.22, 4);
      dot(c, ink(0.55), x + u * 0.1, g - u * 0.275, u * 0.025, u * 0.03);
      box(c, 0.6, x + u * 0.4, g - u * 0.31, u * 0.04, u * 0.062);
    },
  },
  range: {
    wide: 0.36,
    draw(c, x, g, u, t) {
      block(c, u, 0.34, x, g - u * 0.248, u * 0.36, u * 0.248);
      edge(c, 0.7, u, x + u * 0.04, g - u * 0.17, u * 0.28, u * 0.13);
      blank(c, 0.55, x + u * 0.07, g - u * 0.145, u * 0.22, u * 0.07);
      box(c, 0.8, x + u * 0.05, g - u * 0.19, u * 0.26, u * 0.012);
      for (let i = 0; i < 4; i++) dot(c, ink(0.8), x + u * (0.07 + i * 0.073), g - u * 0.222, u * 0.012);
      box(c, 0.65, x + u * 0.09, g - u * 0.33, u * 0.13, u * 0.082);
      box(c, 0.8, x + u * 0.08, g - u * 0.342, u * 0.15, u * 0.015);
      for (let i = 0; i < 6; i++) {
        const p = (t * 0.12 + i / 6) % 1;
        dot(c, ink(0.2 * (1 - p)), x + u * 0.155 + Math.sin(p * 7 + i) * u * 0.03, g - u * (0.37 + p * 0.14), u * (0.012 + p * 0.03));
      }
      shape(c, ink(0.46), [[x, g - u * 0.52], [x + u * 0.36, g - u * 0.52], [x + u * 0.29, g - u * 0.6], [x + u * 0.07, g - u * 0.6]]);
      box(c, 0.55, x + u * 0.12, g - u * 0.8, u * 0.12, u * 0.2);
      box(c, 0.75, x, g - u * 0.522, u * 0.36, u * 0.016);
    },
  },
  fridge: {
    wide: 0.28,
    draw(c, x, g, u) {
      block(c, u, 0.22, x, g - u * 0.56, u * 0.28, u * 0.56);
      line(c, 0.6, Math.max(1, u * 0.009), [[x + u * 0.14, g - u * 0.56], [x + u * 0.14, g - u * 0.2]]);
      line(c, 0.6, Math.max(1, u * 0.009), [[x, g - u * 0.2], [x + u * 0.28, g - u * 0.2]]);
      box(c, 0.8, x + u * 0.11, g - u * 0.48, u * 0.014, u * 0.2);
      box(c, 0.8, x + u * 0.158, g - u * 0.48, u * 0.014, u * 0.2);
      box(c, 0.8, x + u * 0.07, g - u * 0.17, u * 0.14, u * 0.014);
      box(c, 0.5, x + u * 0.035, g - u * 0.4, u * 0.055, u * 0.09);
    },
  },
  island: {
    wide: 0.56,
    draw(c, x, g, u, t) {
      for (const at of [0.17, 0.4]) {
        line(c, 0.6, Math.max(1, u * 0.008), [[x + u * at, 0], [x + u * at, g - u * 0.56]]);
        shape(c, ink(0.62), [[x + u * (at - 0.055), g - u * 0.5], [x + u * (at + 0.055), g - u * 0.5], [x + u * (at + 0.022), g - u * 0.57], [x + u * (at - 0.022), g - u * 0.57]]);
        dot(c, paper(0.8 + 0.1 * Math.sin(t * 0.8 + at * 9)), x + u * at, g - u * 0.495, u * 0.028, u * 0.012);
        shape(c, paper(0.24), [[x + u * (at - 0.05), g - u * 0.49], [x + u * (at + 0.05), g - u * 0.49], [x + u * (at + 0.12), g - u * 0.25], [x + u * (at - 0.12), g - u * 0.25]]);
      }
      block(c, u, 0.3, x + u * 0.03, g - u * 0.22, u * 0.5, u * 0.22);
      fronts(c, u, x + u * 0.03, g - u * 0.2, u * 0.5, u * 0.2, 3);
      box(c, 0.75, x, g - u * 0.25, u * 0.56, u * 0.032);
      dot(c, ink(0.55), x + u * 0.3, g - u * 0.265, u * 0.05, u * 0.022);
      for (const at of [0.04, 0.45]) {
        box(c, 0.78, x + u * at, g - u * 0.15, u * 0.09, u * 0.022);
        line(c, 0.7, Math.max(1, u * 0.012), [[x + u * (at + 0.015), g - u * 0.13], [x + u * at, g + u * 0.035]]);
        line(c, 0.7, Math.max(1, u * 0.012), [[x + u * (at + 0.075), g - u * 0.13], [x + u * (at + 0.09), g + u * 0.035]]);
      }
    },
  },
  sink: {
    wide: 0.42,
    draw(c, x, g, u, t) {
      pane(c, u, x + u * 0.07, g - u * 0.62, u * 0.28, u * 0.26);
      counter(c, u, x, g, u * 0.42, 3);
      line(c, 0.8, Math.max(1, u * 0.016), [[x + u * 0.25, g - u * 0.25], [x + u * 0.25, g - u * 0.33], [x + u * 0.19, g - u * 0.33], [x + u * 0.19, g - u * 0.3]]);
      const drop = (t * 1.3) % 1;
      box(c, 0.6, x + u * 0.187, g - u * (0.3 - drop * 0.04), Math.max(1, u * 0.007), u * 0.015);
      dot(c, ink(0.5), x + u * 0.36, g - u * 0.285, u * 0.022, u * 0.036);
      tree(c, x + u * 0.07, g - u * 0.248, u * 0.1, 0.5);
    },
  },
  vanity: {
    wide: 0.42,
    draw(c, x, g, u) {
      dot(c, ink(0.55), x + u * 0.21, g - u * 0.47, u * 0.13, u * 0.15);
      dot(c, paper(0.9), x + u * 0.21, g - u * 0.47, u * 0.113, u * 0.133);
      shape(c, ink(0.14), [[x + u * 0.13, g - u * 0.4], [x + u * 0.26, g - u * 0.57], [x + u * 0.29, g - u * 0.54], [x + u * 0.16, g - u * 0.37]]);
      for (const at of [0.01, 0.37]) {
        box(c, 0.6, x + u * at, g - u * 0.52, u * 0.04, u * 0.11);
        dot(c, paper(0.85), x + u * (at + 0.02), g - u * 0.485, u * 0.016, u * 0.03);
      }
      block(c, u, 0.34, x + u * 0.02, g - u * 0.19, u * 0.38, u * 0.16);
      fronts(c, u, x + u * 0.02, g - u * 0.19, u * 0.38, u * 0.16, 2);
      box(c, 0.75, x, g - u * 0.22, u * 0.42, u * 0.032);
      shape(c, ink(0.16), [[x + u * 0.12, g - u * 0.22], [x + u * 0.3, g - u * 0.22], [x + u * 0.28, g - u * 0.265], [x + u * 0.14, g - u * 0.265]]);
      line(c, 0.8, Math.max(1, u * 0.014), [[x + u * 0.21, g - u * 0.265], [x + u * 0.21, g - u * 0.31], [x + u * 0.235, g - u * 0.31]]);
      box(c, 0.6, x + u * 0.05, g - u * 0.265, u * 0.03, u * 0.045);
      box(c, 0.65, x + u * 0.05, g - u * 0.03, u * 0.02, u * 0.03);
      box(c, 0.65, x + u * 0.35, g - u * 0.03, u * 0.02, u * 0.03);
    },
  },
  tub: {
    wide: 0.55,
    draw(c, x, g, u, t, seed) {
      c.fillStyle = ink(0.12);
      c.beginPath();
      c.moveTo(x + u * 0.02, g - u * 0.2);
      c.bezierCurveTo(x + u * 0.04, g - u * 0.02, x + u * 0.12, g - u * 0.03, x + u * 0.28, g - u * 0.03);
      c.bezierCurveTo(x + u * 0.48, g - u * 0.03, x + u * 0.52, g - u * 0.08, x + u * 0.54, g - u * 0.23);
      c.closePath();
      c.fill();
      c.strokeStyle = ink(0.75);
      c.lineWidth = Math.max(1, u * 0.012);
      c.stroke();
      box(c, 0.6, x, g - u * 0.225, u * 0.56, u * 0.02);
      for (const at of [0.09, 0.46]) dot(c, ink(0.75), x + u * at, g - u * 0.018, u * 0.022, u * 0.025);
      for (let i = 0; i < 14; i++) {
        const rise = (t * 0.04 + pick(seed + i)) % 1;
        dot(c, paper(0.95), x + u * (0.08 + pick(seed + i * 3) * 0.36), g - u * (0.235 + (i < 10 ? pick(i) * 0.03 : rise * 0.2)), u * (0.012 + pick(i + 5) * 0.018));
        dot(c, ink(0.16), x + u * (0.08 + pick(seed + i * 3) * 0.36), g - u * (0.228 + (i < 10 ? pick(i) * 0.03 : rise * 0.2)), u * 0.008);
      }
      line(c, 0.75, Math.max(1, u * 0.016), [[x + u * 0.535, g], [x + u * 0.535, g - u * 0.33], [x + u * 0.47, g - u * 0.33], [x + u * 0.47, g - u * 0.3]]);
    },
  },
  shower: {
    wide: 0.36,
    draw(c, x, g, u, t) {
      box(c, 0.1, x, g - u * 0.66, u * 0.36, u * 0.66);
      for (let r = 0; r <= 11; r++) line(c, 0.24, 1, [[x, g - u * 0.06 * r], [x + u * 0.36, g - u * 0.06 * r]]);
      for (let r = 0; r < 11; r++) for (let i = 0; i < 4; i++) box(c, 0.24, x + u * (0.09 * i + (r % 2) * 0.045), g - u * 0.06 * (r + 1), 1, u * 0.06);
      line(c, 0.75, Math.max(1, u * 0.015), [[x + u * 0.04, g - u * 0.3], [x + u * 0.04, g - u * 0.58], [x + u * 0.13, g - u * 0.58]]);
      dot(c, ink(0.8), x + u * 0.14, g - u * 0.568, u * 0.04, u * 0.016);
      for (let i = 0; i < 22; i++) {
        const p = (t * 0.55 + pick(i)) % 1;
        box(c, 0.45, x + u * (0.11 + pick(i + 7) * 0.06 + p * (pick(i + 2) - 0.4) * 0.09), g - u * (0.55 - p * 0.5), Math.max(1, u * 0.007), u * 0.024);
      }
      shape(c, paper(0.3), [[x + u * 0.2, g], [x + u * 0.31, g - u * 0.62], [x + u * 0.35, g - u * 0.62], [x + u * 0.24, g]]);
      edge(c, 0.6, u, x, g - u * 0.66, u * 0.36, u * 0.66);
      box(c, 0.75, x + u * 0.3, g - u * 0.34, u * 0.015, u * 0.09);
    },
  },
  toilet: {
    wide: 0.22,
    draw(c, x, g, u) {
      block(c, u, 0.14, x + u * 0.09, g - u * 0.31, u * 0.11, u * 0.16);
      shape(c, ink(0.16), [[x + u * 0.01, g - u * 0.15], [x + u * 0.2, g - u * 0.15], [x + u * 0.17, g - u * 0.07], [x + u * 0.15, g], [x + u * 0.07, g], [x + u * 0.07, g - u * 0.06]]);
      line(c, 0.65, Math.max(1, u * 0.008), [[x + u * 0.01, g - u * 0.15], [x + u * 0.07, g - u * 0.06], [x + u * 0.07, g], [x + u * 0.15, g], [x + u * 0.19, g - u * 0.15]]);
      box(c, 0.7, x, g - u * 0.17, u * 0.21, u * 0.022);
    },
  },
  laundry: {
    wide: 0.48,
    draw(c, x, g, u, t) {
      for (let i = 0; i < 2; i++) {
        const lx = x + u * 0.245 * i;
        block(c, u, 0.18, lx, g - u * 0.27, u * 0.232, u * 0.27);
        box(c, 0.45, lx + u * 0.015, g - u * 0.255, u * 0.202, u * 0.04);
        dot(c, ink(0.8), lx + u * 0.18, g - u * 0.235, u * 0.013);
        const cx = lx + u * 0.116;
        const cy = g - u * 0.11;
        dot(c, ink(0.72), cx, cy, u * 0.08);
        dot(c, paper(0.8), cx, cy, u * 0.06);
        const a = t * (i ? 1.1 : 2.2) + i;
        dot(c, ink(0.3), cx + Math.cos(a) * u * 0.022, cy + Math.sin(a) * u * 0.022, u * 0.028);
        dot(c, ink(0.18), cx - Math.cos(a) * u * 0.028, cy - Math.sin(a) * u * 0.028, u * 0.022);
      }
      box(c, 0.6, x, g - u * 0.46, u * 0.48, u * 0.02);
      for (let i = 0; i < 4; i++) block(c, u, 0.2 + (i % 2) * 0.2, x + u * (0.05 + i * 0.09), g - u * (0.52 + (i % 3) * 0.012), u * 0.06, u * (0.06 + (i % 3) * 0.012));
      box(c, 0.45, x + u * 0.02, g - u * 0.35, u * 0.12, u * 0.08);
    },
  },
  sofa: {
    wide: 0.54,
    draw(c, x, g, u) {
      block(c, u, 0.34, x + u * 0.05, g - u * 0.25, u * 0.44, u * 0.16);
      block(c, u, 0.3, x + u * 0.07, g - u * 0.13, u * 0.4, u * 0.08);
      line(c, 0.6, Math.max(1, u * 0.009), [[x + u * 0.27, g - u * 0.25], [x + u * 0.27, g - u * 0.05]]);
      for (const at of [0, 0.46]) block(c, u, 0.46, x + u * at, g - u * 0.18, u * 0.08, u * 0.14);
      for (const at of [0.04, 0.49]) line(c, 0.8, Math.max(1, u * 0.016), [[x + u * at, g - u * 0.04], [x + u * at, g]]);
      shape(c, ink(0.16), [[x + u * 0.09, g - u * 0.14], [x + u * 0.2, g - u * 0.16], [x + u * 0.19, g - u * 0.23], [x + u * 0.1, g - u * 0.22]]);
      line(c, 0.7, Math.max(1, u * 0.012), [[x + u * 0.52, g], [x + u * 0.52, g - u * 0.44]]);
      shape(c, ink(0.4), [[x + u * 0.47, g - u * 0.4], [x + u * 0.575, g - u * 0.4], [x + u * 0.55, g - u * 0.49], [x + u * 0.495, g - u * 0.49]]);
      shape(c, paper(0.3), [[x + u * 0.48, g - u * 0.4], [x + u * 0.565, g - u * 0.4], [x + u * 0.62, g - u * 0.2], [x + u * 0.43, g - u * 0.2]]);
    },
  },
  media: {
    wide: 0.5,
    draw(c, x, g, u, t) {
      for (let i = 0; i < 16; i++) box(c, 0.14, x + u * 0.032 * i, g - u * 0.66, u * 0.012, u * 0.52);
      block(c, u, 0.3, x, g - u * 0.13, u * 0.5, u * 0.11);
      fronts(c, u, x, g - u * 0.13, u * 0.5, u * 0.11, 4);
      box(c, 0.86, x + u * 0.05, g - u * 0.47, u * 0.4, u * 0.25);
      const glow = 0.18 + 0.08 * Math.sin(t * 0.9);
      shape(c, paper(glow), [[x + u * 0.07, g - u * 0.24], [x + u * 0.18, g - u * 0.45], [x + u * 0.27, g - u * 0.45], [x + u * 0.16, g - u * 0.24]]);
      for (const at of [0.04, 0.45]) box(c, 0.8, x + u * at, g - u * 0.02, u * 0.015, u * 0.02);
    },
  },
  fireplace: {
    wide: 0.4,
    draw(c, x, g, u, t) {
      block(c, u, 0.2, x + u * 0.03, g - u * 0.66, u * 0.34, u * 0.66);
      for (let r = 0; r < 14; r++) for (let i = 0; i < 4; i++) edge(c, 0.22, u, x + u * (0.03 + i * 0.09 - (r % 2) * 0.045), g - u * 0.047 * (r + 1), u * 0.09, u * 0.047);
      box(c, 0.88, x + u * 0.09, g - u * 0.2, u * 0.22, u * 0.18);
      for (let i = 0; i < 4; i++) {
        const cx = x + u * (0.13 + i * 0.047);
        const tip = 0.09 + 0.035 * Math.sin(t * 5 + i * 2.1);
        shape(c, paper(0.85), [[cx - u * 0.026, g - u * 0.04], [cx + u * 0.008 * Math.sin(t * 3 + i), g - u * (0.04 + tip)], [cx + u * 0.026, g - u * 0.04]]);
      }
      box(c, 0.72, x, g - u * 0.3, u * 0.4, u * 0.035);
      dot(c, ink(0.6), x + u * 0.1, g - u * 0.325, u * 0.018, u * 0.028);
      pane(c, u, x + u * 0.13, g - u * 0.52, u * 0.14, u * 0.14);
    },
  },
  bed: {
    wide: 0.54,
    draw(c, x, g, u) {
      block(c, u, 0.42, x + u * 0.46, g - u * 0.32, u * 0.06, u * 0.32);
      block(c, u, 0.14, x, g - u * 0.14, u * 0.47, u * 0.08);
      box(c, 0.45, x, g - u * 0.14, u * 0.3, u * 0.085);
      box(c, 0.6, x + u * 0.29, g - u * 0.14, u * 0.02, u * 0.085);
      dot(c, ink(0.22), x + u * 0.4, g - u * 0.17, u * 0.055, u * 0.032);
      for (const at of [0.01, 0.5]) box(c, 0.8, x + u * at, g - u * 0.06, u * 0.018, u * 0.06);
      pane(c, u, x + u * 0.1, g - u * 0.56, u * 0.24, u * 0.2);
    },
  },
  desk: {
    wide: 0.42,
    draw(c, x, g, u, t) {
      box(c, 0.72, x, g - u * 0.22, u * 0.42, u * 0.028);
      line(c, 0.7, Math.max(1, u * 0.016), [[x + u * 0.03, g - u * 0.2], [x + u * 0.01, g]]);
      block(c, u, 0.28, x + u * 0.29, g - u * 0.19, u * 0.11, u * 0.19);
      box(c, 0.86, x + u * 0.09, g - u * 0.4, u * 0.19, u * 0.13);
      blank(c, 0.4 + 0.1 * Math.sin(t), x + u * 0.102, g - u * 0.388, u * 0.166, u * 0.106);
      box(c, 0.75, x + u * 0.175, g - u * 0.27, u * 0.018, u * 0.05);
      line(c, 0.7, Math.max(1, u * 0.012), [[x + u * 0.36, g - u * 0.22], [x + u * 0.39, g - u * 0.33], [x + u * 0.33, g - u * 0.37]]);
      dot(c, ink(0.7), x + u * 0.32, g - u * 0.36, u * 0.026, u * 0.018);
      for (let r = 0; r < 2; r++) {
        box(c, 0.55, x + u * 0.02, g - u * (0.5 + r * 0.11), u * 0.38, u * 0.016);
        for (let i = 0; i < 8; i++) box(c, 0.25 + pick(i + r * 9) * 0.4, x + u * (0.04 + i * 0.027), g - u * (0.5 + r * 0.11 + 0.05 + pick(i) * 0.03), u * 0.022, u * (0.05 + pick(i) * 0.03));
      }
    },
  },
  shelves: {
    wide: 0.36,
    draw(c, x, g, u, _t, seed) {
      block(c, u, 0.08, x, g - u * 0.58, u * 0.36, u * 0.58);
      for (let r = 0; r < 4; r++) {
        const y = g - u * 0.145 * r;
        box(c, 0.6, x, y - u * 0.016, u * 0.36, u * 0.016);
        let at = 0.025;
        for (let i = 0; at < 0.29; i++) {
          const n = seed + r * 17 + i;
          const wide = 0.022 + pick(n) * 0.055;
          const tall = 0.05 + pick(n + 3) * 0.065;
          if (pick(n + 5) > 0.25) block(c, u, 0.18 + pick(n + 1) * 0.4, x + u * at, y - u * (0.016 + tall), u * wide, u * tall);
          at += wide + 0.014;
        }
      }
    },
  },
  stairs: {
    wide: 0.56,
    draw(c, x, g, u) {
      const n = 8;
      const run = (u * 0.52) / n;
      const rise = (u * 0.46) / n;
      const pts: [number, number][] = [[x, g]];
      for (let i = 0; i < n; i++) pts.push([x + run * i, g - rise * (i + 1)], [x + run * (i + 1), g - rise * (i + 1)]);
      pts.push([x + run * n, g]);
      shape(c, ink(0.24), pts);
      for (let i = 0; i < n; i++) {
        box(c, 0.72, x + run * i - u * 0.008, g - rise * (i + 1), run + u * 0.008, u * 0.016);
        line(c, 0.6, Math.max(1, u * 0.01), [[x + run * (i + 0.5), g - rise * (i + 1)], [x + run * (i + 0.5), g - rise * (i + 1) - u * 0.17]]);
      }
      line(c, 0.82, Math.max(1, u * 0.022), [[x + run * 0.3, g - rise - u * 0.17], [x + run * (n - 0.4), g - rise * n - u * 0.17]]);
      box(c, 0.8, x + run * 0.2, g - rise - u * 0.19, u * 0.024, u * 0.19 + rise);
    },
  },
  window: {
    wide: 0.4,
    draw(c, x, g, u) {
      pane(c, u, x + u * 0.06, g - u * 0.56, u * 0.28, u * 0.34);
      for (const side of [0, 1]) {
        const at = x + u * (side ? 0.335 : 0.015);
        shape(c, ink(0.34), [[at, g - u * 0.6], [at + u * 0.05, g - u * 0.6], [at + u * (side ? 0.065 : 0.035), g - u * 0.19], [at + u * (side ? 0.015 : -0.015), g - u * 0.19]]);
      }
      box(c, 0.8, x, g - u * 0.615, u * 0.4, u * 0.015);
    },
  },
  door: {
    wide: 0.28,
    draw(c, x, g, u) {
      box(c, 0.55, x + u * 0.02, g - u * 0.54, u * 0.24, u * 0.54);
      block(c, u, 0.24, x + u * 0.04, g - u * 0.52, u * 0.2, u * 0.52);
      for (const [y, h] of [[0.48, 0.16], [0.28, 0.24]]) edge(c, 0.55, u, x + u * 0.07, g - u * y, u * 0.14, u * h);
      dot(c, ink(0.9), x + u * 0.21, g - u * 0.27, u * 0.016);
    },
  },
  tile: {
    wide: 0.46,
    draw(c, x, g, u) {
      for (let r = 0; r < 6; r++)
        for (let i = 0; i < 5; i++) {
          if (r > 2 && i > 7 - r) continue;
          const a = (i + r) % 2 ? 0.14 : 0.34;
          box(c, a, x + u * (0.02 + i * 0.075), g - u * (0.2 + 0.075 * (r + 1)), u * 0.069, u * 0.069);
          blank(c, 0.5, x + u * (0.02 + i * 0.075), g - u * (0.2 + 0.075 * (r + 1)), u * 0.069, u * 0.01);
        }
      for (let i = 0; i < 6; i++) block(c, u, 0.2 + (i % 2) * 0.16, x + u * 0.04, g - u * 0.026 * (i + 1), u * 0.18, u * 0.026);
      shape(c, ink(0.55), [[x + u * 0.28, g], [x + u * 0.3, g - u * 0.11], [x + u * 0.42, g - u * 0.11], [x + u * 0.44, g]]);
      line(c, 0.8, Math.max(1, u * 0.012), [[x + u * 0.36, g - u * 0.11], [x + u * 0.42, g - u * 0.2]]);
    },
  },
  flooring: {
    wide: 0.5,
    draw(c, x, g, u) {
      for (let i = 0; i < 7; i++) block(c, u, 0.16 + pick(i) * 0.24, x + u * (0.015 * (i % 3)), g - u * 0.034 * (i + 1), u * 0.34, u * 0.034);
      line(c, 0.75, Math.max(1, u * 0.03), [[x + u * 0.38, g], [x + u * 0.48, g - u * 0.42]]);
      line(c, 0.55, Math.max(1, u * 0.03), [[x + u * 0.42, g], [x + u * 0.5, g - u * 0.36]]);
      block(c, u, 0.34, x + u * 0.12, g - u * 0.3, u * 0.14, u * 0.056);
      dot(c, ink(0.8), x + u * 0.15, g - u * 0.3, u * 0.02);
    },
  },
  paint: {
    wide: 0.44,
    draw(c, x, g, u, t) {
      const reach = 0.3 + 0.08 * Math.sin(t * 0.6);
      shape(c, ink(0.34), [[x + u * 0.1, g - u * 0.66], [x + u * 0.3, g - u * 0.66], [x + u * 0.3, g - u * reach], [x + u * 0.25, g - u * (reach - 0.03)], [x + u * 0.2, g - u * reach], [x + u * 0.14, g - u * (reach + 0.04)], [x + u * 0.1, g - u * reach]]);
      box(c, 0.75, x + u * 0.11, g - u * reach - u * 0.04, u * 0.18, u * 0.06);
      line(c, 0.75, Math.max(1, u * 0.012), [[x + u * 0.29, g - u * (reach + 0.01)], [x + u * 0.32, g - u * (reach - 0.05)], [x + u * 0.2, g - u * (reach - 0.09)], [x + u * 0.24, g - u * 0.03]]);
      for (const [at, a] of [[0.02, 0.55], [0.33, 0.3]]) {
        block(c, u, a, x + u * at, g - u * 0.11, u * 0.1, u * 0.11);
        dot(c, ink(0.8), x + u * (at + 0.05), g - u * 0.11, u * 0.05, u * 0.012);
      }
    },
  },
  ladder: {
    wide: 0.24,
    draw(c, x, g, u) {
      const w = Math.max(1, u * 0.018);
      line(c, 0.75, w, [[x + u * 0.01, g], [x + u * 0.11, g - u * 0.54]]);
      line(c, 0.6, w, [[x + u * 0.23, g], [x + u * 0.13, g - u * 0.54]]);
      for (let i = 1; i < 6; i++) line(c, 0.65, w * 0.8, [[x + u * (0.01 + 0.0167 * i), g - u * 0.09 * i], [x + u * (0.13 + 0.0022 * i), g - u * 0.09 * i]]);
      box(c, 0.8, x + u * 0.085, g - u * 0.565, u * 0.07, u * 0.028);
      block(c, u, 0.45, x + u * 0.095, g - u * 0.62, u * 0.05, u * 0.055);
    },
  },
  sawhorse: {
    wide: 0.36,
    draw(c, x, g, u) {
      const w = Math.max(1, u * 0.018);
      for (const at of [0.06, 0.29]) {
        line(c, 0.7, w, [[x + u * at, g - u * 0.18], [x + u * (at - 0.05), g]]);
        line(c, 0.7, w, [[x + u * at, g - u * 0.18], [x + u * (at + 0.05), g]]);
      }
      block(c, u, 0.4, x + u * 0.01, g - u * 0.21, u * 0.34, u * 0.035);
      block(c, u, 0.18, x + u * 0.05, g - u * 0.238, u * 0.28, u * 0.026);
      dot(c, ink(0.65), x + u * 0.13, g - u * 0.275, u * 0.045);
      dot(c, paper(0.7), x + u * 0.13, g - u * 0.275, u * 0.012);
      line(c, 0.75, w * 1.2, [[x + u * 0.13, g - u * 0.31], [x + u * 0.2, g - u * 0.34], [x + u * 0.22, g - u * 0.25]]);
    },
  },
  lumber: {
    wide: 0.36,
    draw(c, x, g, u) {
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 5 - (r > 2 ? 2 : 0); i++) {
          const lx = x + u * (0.015 + i * 0.064 + (r % 2) * 0.01);
          block(c, u, 0.2 + pick(r * 7 + i) * 0.2, lx, g - u * (0.03 + 0.042 * (r + 1)), u * 0.06, u * 0.038);
          dot(c, ink(0.55), lx + u * 0.03, g - u * (0.011 + 0.042 * (r + 1)), u * 0.012, u * 0.008);
        }
      for (const at of [0.03, 0.29]) box(c, 0.75, x + u * at, g - u * 0.03, u * 0.04, u * 0.03);
    },
  },
  drywall: {
    wide: 0.44,
    draw(c, x, g, u) {
      for (let i = 0; i < 12; i++) box(c, 0.45, x + u * 0.04 * i, g - u * 0.62, u * 0.012, u * 0.62);
      box(c, 0.65, x, g - u * 0.635, u * 0.455, u * 0.016);
      for (const [at, high] of [[0, 0.62], [0.15, 0.4]]) {
        blank(c, 0.92, x + u * at, g - u * high, u * 0.145, u * high);
        box(c, 0.1, x + u * at, g - u * high, u * 0.145, u * high);
        edge(c, 0.55, u, x + u * at, g - u * high, u * 0.145, u * high);
        for (let i = 0; i < high * 20; i++) dot(c, ink(0.55), x + u * (at + 0.072), g - u * (0.03 + i * 0.05), u * 0.006);
      }
    },
  },
  panel: {
    wide: 0.3,
    draw(c, x, g, u, t) {
      block(c, u, 0.3, x + u * 0.05, g - u * 0.54, u * 0.2, u * 0.3);
      for (let r = 0; r < 6; r++) for (const at of [0.075, 0.16]) box(c, 0.75, x + u * at, g - u * (0.5 - r * 0.038), u * 0.065, u * 0.022);
      line(c, 0.6, Math.max(1, u * 0.012), [[x + u * 0.1, g - u * 0.54], [x + u * 0.1, g - u * 0.7]]);
      line(c, 0.6, Math.max(1, u * 0.012), [[x + u * 0.19, g - u * 0.54], [x + u * 0.19, g - u * 0.66], [x + u * 0.3, g - u * 0.66]]);
      dot(c, ink(0.2 + 0.6 * Math.max(0, Math.sin(t * 2))), x + u * 0.225, g - u * 0.265, u * 0.012);
    },
  },

  house: { wide: 0.72, draw: (c, x, g, u, t, seed) => house(c, x + u * 0.03, g, u * 0.46, seed % 37, t) },
  garage: {
    wide: 0.62,
    draw(c, x, g, u) {
      shape(c, ink(0.22), [[x + u * 0.04, g], [x + u * 0.04, g - u * 0.3], [x + u * 0.31, g - u * 0.5], [x + u * 0.58, g - u * 0.3], [x + u * 0.58, g]]);
      line(c, 0.75, Math.max(1, u * 0.03), [[x, g - u * 0.28], [x + u * 0.31, g - u * 0.515], [x + u * 0.62, g - u * 0.28]]);
      block(c, u, 0.1, x + u * 0.11, g - u * 0.24, u * 0.4, u * 0.24);
      for (let r = 1; r < 4; r++) line(c, 0.55, Math.max(1, u * 0.008), [[x + u * 0.11, g - u * 0.06 * r], [x + u * 0.51, g - u * 0.06 * r]]);
      for (let i = 0; i < 4; i++) box(c, 0.6, x + u * (0.13 + i * 0.096), g - u * 0.222, u * 0.07, u * 0.028);
      dot(c, ink(0.5), x + u * 0.31, g - u * 0.37, u * 0.035);
      dot(c, paper(0.85), x + u * 0.31, g - u * 0.37, u * 0.022);
    },
  },
  deck: {
    wide: 0.6,
    draw(c, x, g, u) {
      for (const at of [0.03, 0.2, 0.38, 0.55]) box(c, 0.7, x + u * at, g - u * 0.11, u * 0.028, u * 0.11);
      for (let i = 0; i < 16; i++) box(c, i % 2 ? 0.24 : 0.36, x + u * 0.0375 * i, g - u * 0.13, u * 0.0375, u * 0.03);
      box(c, 0.75, x, g - u * 0.105, u * 0.6, u * 0.012);
      for (let i = 0; i <= 14; i++) if (i < 9 || i > 12) line(c, 0.62, Math.max(1, u * 0.009), [[x + u * (0.008 + i * 0.0417), g - u * 0.13], [x + u * (0.008 + i * 0.0417), g - u * 0.25]]);
      box(c, 0.82, x, g - u * 0.262, u * 0.385, u * 0.022);
      box(c, 0.82, x + u * 0.54, g - u * 0.262, u * 0.06, u * 0.022);
      for (let i = 0; i < 3; i++) box(c, 0.45 + i * 0.1, x + u * (0.39 - i * 0.012), g - u * (0.09 - i * 0.033), u * (0.14 + i * 0.024), u * 0.022);
      line(c, 0.75, Math.max(1, u * 0.01), [[x + u * 0.11, g - u * 0.13], [x + u * 0.11, g - u * 0.44]]);
      shape(c, ink(0.5), [[x + u * 0.01, g - u * 0.4], [x + u * 0.11, g - u * 0.48], [x + u * 0.21, g - u * 0.4]]);
      block(c, u, 0.35, x + u * 0.19, g - u * 0.19, u * 0.09, u * 0.015);
      block(c, u, 0.45, x + u * 0.29, g - u * 0.22, u * 0.04, u * 0.09);
    },
  },
  fence: {
    wide: 0.54,
    draw(c, x, g, u, _t, seed) {
      for (const y of [0.22, 0.08]) box(c, 0.6, x, g - u * y, u * 0.54, u * 0.022);
      for (let i = 0; i < 12; i++) {
        const lx = x + u * 0.046 * i;
        const top = g - u * (0.28 + (i > 9 && seed % 2 ? 0 : 0.008 * (i % 2)));
        shape(c, ink(i === 7 || i === 8 ? 0.14 : 0.3), [[lx, g], [lx, top], [lx + u * 0.016, top - u * 0.025], [lx + u * 0.032, top], [lx + u * 0.032, g]]);
        line(c, 0.55, 1, [[lx, g], [lx, top], [lx + u * 0.016, top - u * 0.025], [lx + u * 0.032, top], [lx + u * 0.032, g]]);
      }
      for (const at of [0, 0.51]) block(c, u, 0.5, x + u * at, g - u * 0.34, u * 0.034, u * 0.34);
    },
  },
  roofing: {
    wide: 0.78,
    draw(c, x, g, u, t) {
      block(c, u, 0.14, x + u * 0.1, g - u * 0.24, u * 0.58, u * 0.24);
      for (const at of [0.16, 0.5]) pane(c, u, x + u * at, g - u * 0.18, u * 0.1, u * 0.1);
      box(c, 0.6, x + u * 0.34, g - u * 0.17, u * 0.09, u * 0.17);
      shape(c, ink(0.2), [[x + u * 0.04, g - u * 0.23], [x + u * 0.22, g - u * 0.55], [x + u * 0.56, g - u * 0.55], [x + u * 0.74, g - u * 0.23]]);
      // Laid courses are dark; the rows still to do are bare underlay.
      for (let r = 0; r < 9; r++) {
        const y = g - u * (0.23 + 0.0355 * (r + 1));
        const inset = u * (0.04 + 0.02 * (r + 1));
        const end = r < 5 ? x + u * 0.74 - inset : x + u * (0.38 - (r - 5) * 0.035);
        for (let lx = x + inset + (r % 2) * u * 0.022, i = 0; lx < end - u * 0.02; lx += u * 0.045, i++) box(c, 0.45 + pick(r * 13 + i) * 0.3, lx, y, u * 0.04, u * 0.03);
      }
      line(c, 0.85, Math.max(1, u * 0.014), [[x + u * 0.04, g - u * 0.23], [x + u * 0.22, g - u * 0.55], [x + u * 0.56, g - u * 0.55], [x + u * 0.74, g - u * 0.23]]);
      // One roofer, tapping a course down.
      const hit = Math.max(0, Math.sin(t * 4)) * 0.035;
      dot(c, ink(0.9), x + u * 0.46, g - u * 0.52, u * 0.028);
      line(c, 0.9, Math.max(1, u * 0.035), [[x + u * 0.47, g - u * 0.495], [x + u * 0.5, g - u * 0.43], [x + u * 0.54, g - u * 0.45], [x + u * 0.55, g - u * 0.4]]);
      line(c, 0.85, Math.max(1, u * 0.016), [[x + u * 0.47, g - u * 0.48], [x + u * 0.42, g - u * (0.46 + hit)]]);
      block(c, u, 0.5, x + u * 0.58, g - u * 0.46, u * 0.09, u * 0.045);
    },
  },
  addition: {
    wide: 0.74,
    draw(c, x, g, u, t, seed) {
      framing(c, x + u * 0.06, g, u * 0.4);
      for (const at of [0.04, 0.66]) line(c, 0.5, Math.max(1, u * 0.01), [[x + u * at, g], [x + u * at, g - u * 0.4]]);
      house(c, x + u * 0.5, g, u * 0.24, seed % 19, t);
    },
  },
  framing: { wide: 0.68, draw: (c, x, g, u) => framing(c, x + u * 0.05, g, u * 0.34) },
  shed: {
    wide: 0.4,
    draw(c, x, g, u) {
      block(c, u, 0.18, x + u * 0.05, g - u * 0.26, u * 0.3, u * 0.26);
      for (let i = 1; i < 8; i++) line(c, 0.28, 1, [[x + u * (0.05 + i * 0.0375), g - u * 0.26], [x + u * (0.05 + i * 0.0375), g]]);
      shape(c, ink(0.55), [[x + u * 0.01, g - u * 0.25], [x + u * 0.2, g - u * 0.4], [x + u * 0.39, g - u * 0.25]]);
      block(c, u, 0.45, x + u * 0.13, g - u * 0.19, u * 0.14, u * 0.19);
      line(c, 0.75, Math.max(1, u * 0.01), [[x + u * 0.13, g - u * 0.19], [x + u * 0.27, g]]);
      line(c, 0.75, Math.max(1, u * 0.01), [[x + u * 0.27, g - u * 0.19], [x + u * 0.13, g]]);
    },
  },
  pergola: {
    wide: 0.5,
    draw(c, x, g, u, t) {
      for (const at of [0.04, 0.44]) block(c, u, 0.34, x + u * at, g - u * 0.42, u * 0.03, u * 0.42);
      box(c, 0.75, x, g - u * 0.445, u * 0.5, u * 0.03);
      for (let i = 0; i < 9; i++) box(c, 0.6, x + u * (0.02 + i * 0.056), g - u * 0.48, u * 0.02, u * 0.036);
      let last: [number, number] = [x + u * 0.04, g - u * 0.41];
      for (let i = 1; i <= 8; i++) {
        const next: [number, number] = [x + u * (0.04 + i * 0.054), g - u * (0.41 - Math.sin((i / 8) * Math.PI) * 0.06)];
        line(c, 0.55, 1, [last, next]);
        dot(c, ink(0.35 + 0.45 * Math.max(0, Math.sin(t * 1.4 + i))), next[0], next[1] + u * 0.014, u * 0.012);
        last = next;
      }
      box(c, 0.7, x + u * 0.15, g - u * 0.14, u * 0.2, u * 0.022);
      for (const at of [0.17, 0.32]) box(c, 0.7, x + u * at, g - u * 0.12, u * 0.014, u * 0.12);
    },
  },
  patio: {
    wide: 0.54,
    draw(c, x, g, u) {
      for (let r = 0; r < 3; r++)
        for (let i = 0; i < 8; i++) {
          if (r === 2 && i > 4) continue;
          block(c, u, 0.14 + pick(r * 11 + i) * 0.28, x + u * (i * 0.064 + r * 0.02), g + u * 0.028 * r - u * 0.03, u * 0.06, u * 0.024);
        }
      for (let i = 0; i < 5; i++) block(c, u, 0.3, x + u * 0.4, g - u * 0.03 * (i + 1) - u * 0.03, u * 0.11, u * 0.026);
      line(c, 0.75, Math.max(1, u * 0.014), [[x + u * 0.14, g - u * 0.03], [x + u * 0.22, g - u * 0.32]]);
      box(c, 0.7, x + u * 0.09, g - u * 0.055, u * 0.11, u * 0.032);
    },
  },
  garden: {
    wide: 0.46,
    draw(c, x, g, u, t, seed) {
      block(c, u, 0.34, x + u * 0.02, g - u * 0.08, u * 0.42, u * 0.08);
      for (let i = 0; i < 9; i++) {
        const lx = x + u * (0.05 + i * 0.045);
        const tall = 0.09 + pick(seed + i) * 0.13;
        const sway = Math.sin(t * 0.8 + i) * u * 0.008;
        line(c, 0.6, Math.max(1, u * 0.008), [[lx, g - u * 0.08], [lx + sway, g - u * (0.08 + tall)]]);
        dot(c, ink(0.3 + pick(i) * 0.4), lx + sway, g - u * (0.09 + tall), u * 0.026);
        dot(c, paper(0.8), lx + sway, g - u * (0.09 + tall), u * 0.008);
        dot(c, ink(0.42), lx + u * 0.012, g - u * (0.09 + tall * 0.4), u * 0.02, u * 0.01);
      }
    },
  },
  tree: { wide: 0.34, draw: (c, x, g, u, _t, seed) => tree(c, x + u * 0.17, g, u * (0.44 + pick(seed) * 0.1), 0.42) },
  crane: { wide: 0.6, draw: (c, x, g, u, t) => crane(c, x + u * 0.14, g, u * 0.56, t) },
  excavator: {
    wide: 0.6,
    draw(c, x, g, u, t) {
      const dig = Math.sin(t * 0.5) * 0.04;
      block(c, u, 0.4, x + u * 0.28, g - u * 0.22, u * 0.24, u * 0.14);
      block(c, u, 0.2, x + u * 0.3, g - u * 0.36, u * 0.11, u * 0.14);
      blank(c, 0.8, x + u * 0.315, g - u * 0.34, u * 0.075, u * 0.08);
      line(c, 0.85, Math.max(1, u * 0.034), [[x + u * 0.29, g - u * 0.2], [x + u * 0.17, g - u * (0.4 + dig)], [x + u * 0.07, g - u * (0.14 - dig)]]);
      shape(c, ink(0.8), [[x + u * 0.04, g - u * (0.15 - dig)], [x + u * 0.11, g - u * (0.14 - dig)], [x + u * 0.1, g - u * (0.06 - dig)], [x + u * 0.02, g - u * (0.07 - dig)]]);
      box(c, 0.78, x + u * 0.27, g - u * 0.08, u * 0.27, u * 0.07);
      for (let i = 0; i < 5; i++) dot(c, paper(0.65), x + u * (0.29 + i * 0.057), g - u * 0.045, u * 0.022);
      shape(c, ink(0.34), [[x, g], [x + u * 0.11, g - u * 0.07], [x + u * 0.22, g]]);
    },
  },
};

/** Lays the job's pieces out from the right, where the banner's words leave room. `middle` centres them, for a banner with no words on it. */
export function drawJob(c: Ctx, w: number, h: number, t: number, art: JobArt, middle = false) {
  const g = h * 0.76;
  const inside = art.setting === "inside";
  if (inside) {
    const wall = c.createLinearGradient(0, 0, w, 0);
    wall.addColorStop(0, ink(0));
    wall.addColorStop(1, ink(art.dusk ? 0.14 : 0.07));
    c.fillStyle = wall;
    c.fillRect(0, 0, w, g);
    // Floorboards running toward a point behind the wall.
    box(c, 0.13, 0, g, w, h - g);
    for (let i = -14; i <= 14; i++) line(c, 0.24, 1, [[w * 0.66 + i * h * 0.1, g], [w * 0.66 + i * h * 0.24, h]]);
    box(c, 0.5, 0, g - 1, w, Math.max(1, h * 0.008));
  } else {
    sky(c, w, h, w * (0.55 + pick(art.seed) * 0.2), h * (art.dusk ? 0.55 : 0.24), t + (art.seed % 500));
    if (art.dusk) {
      box(c, 0.1, 0, 0, w, h);
      dot(c, paper(0.95), w * 0.62, h * 0.16, h * 0.035);
    }
    hills(c, w, h, 0.68, 0.24, 0.11, (art.seed % 60) / 10);
    hills(c, w, h, 0.7, 0.12, 0.13, (art.seed % 90) / 9);
    box(c, 0.12, 0, g, w, h - g);
    for (let i = 0; i < 40; i++) box(c, 0.3, pick(art.seed + i) * w, g + pick(i + 7) * (h - g), h * (0.02 + pick(i) * 0.06), 1);
  }

  // As many pieces as fit, first ones first, drawn a little larger when there are few.
  const GAP = inside ? 0.07 : 0.04;
  const room = (middle ? w * 0.94 : Math.max(w * 0.62, Math.min(w * 0.96, h * 1.1))) / h;
  const shown: ArtItem[] = [];
  let wide = 0;
  for (const item of art.items) {
    const next = wide + PIECES[item].wide + (shown.length ? GAP : 0);
    if (shown.length && next > room / 0.82) break;
    shown.push(item);
    wide = next;
  }
  // Never so large that a tall piece loses its top, or so wide that the group runs off the side.
  const scale = Math.min(0.98, Math.max(0.8, room / wide), (w / h / wide) * 0.98);
  const u = h * scale;
  let x = middle ? (w - wide * u) / 2 : w - (wide + 0.04) * u;
  // The first piece is the point of the job, so it goes in the middle of the group.
  const order = shown.reduce<ArtItem[]>((all, item, i) => (i % 2 ? [item, ...all] : [...all, item]), []);
  order.forEach((item, i) => {
    if (!inside && i === 0 && item !== "tree") tree(c, x - u * 0.12, g + h * 0.01, u * 0.26, 0.3);
    PIECES[item].draw(c, x, g, u, t, art.seed + i * 31);
    x += (PIECES[item].wide + GAP) * u;
  });
}
