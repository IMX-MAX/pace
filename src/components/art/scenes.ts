/* Grey drawings for DitherScene. Black is dense, white is empty paper. Everything is measured
   from the height, so a scene keeps its proportions in a short strip or a tall panel. */

export type SceneName = "street" | "site" | "valley" | "rooftops" | "prints" | "flag" | "orb";
export type Ctx = CanvasRenderingContext2D;

export const ink = (a: number) => `rgba(0,0,0,${a})`;
export const paper = (a: number) => `rgba(255,255,255,${a})`;

/** The same "random" number for the same place, so a scene never jumps between frames. */
export function pick(n: number) {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

export function shape(c: Ctx, fill: string, pts: [number, number][]) {
  c.fillStyle = fill;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fill();
}

export function line(c: Ctx, a: number, w: number, pts: [number, number][]) {
  c.strokeStyle = ink(a);
  c.lineWidth = w;
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}

export function sky(c: Ctx, w: number, h: number, sunX: number, sunY: number, t: number) {
  const g = c.createRadialGradient(sunX, sunY, h * 0.08, sunX, sunY, Math.max(w * 0.55, h));
  g.addColorStop(0, ink(0));
  g.addColorStop(0.35, ink(0.05));
  g.addColorStop(1, ink(0.24));
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  // Long flat clouds. Each crosses the whole sky in about ten minutes.
  for (let i = 0; i < 7; i++) {
    const cw = h * (0.7 + pick(i) * 1.1);
    const span = w + cw * 2;
    const x = ((pick(i + 9) * span + t * h * 0.012 * (0.6 + pick(i + 20))) % span) - cw;
    const y = h * (0.08 + pick(i + 31) * 0.34);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = i % 2 ? paper(0.34) : ink(0.07);
      c.beginPath();
      c.ellipse(x + (k - 1) * cw * 0.26, y + (k % 2) * h * 0.02, cw * 0.34, h * (0.022 + 0.012 * k), 0, 0, Math.PI * 2);
      c.fill();
    }
  }
}

export function hills(c: Ctx, w: number, h: number, base: number, rise: number, a: number, seed: number) {
  const pts: [number, number][] = [[0, h]];
  for (let x = 0; x <= w + 4; x += 4) {
    const u = x / h;
    const y = Math.sin(u * 1.3 + seed) * 0.5 + Math.sin(u * 2.9 + seed * 2.3) * 0.28 + Math.sin(u * 7.1 + seed * 5) * 0.07;
    pts.push([x, h * (base - rise * (0.5 + y * 0.6))]);
  }
  pts.push([w, h]);
  shape(c, ink(a), pts);
}

export function tree(c: Ctx, x: number, y: number, s: number, a: number) {
  c.fillStyle = ink(a);
  c.fillRect(x - s * 0.04, y - s * 0.4, s * 0.08, s * 0.4);
  for (let i = 0; i < 4; i++) {
    c.beginPath();
    c.ellipse(x + (i - 1.5) * s * 0.16, y - s * (0.5 + (i % 2) * 0.18), s * 0.24, s * 0.27, 0, 0, Math.PI * 2);
    c.fill();
  }
}

export function house(c: Ctx, x: number, y: number, s: number, seed: number, t: number) {
  const wide = s * (0.95 + pick(seed) * 0.45);
  const tall = s * (0.5 + pick(seed + 3) * 0.24);
  const roof = s * (0.34 + pick(seed + 5) * 0.12);
  const side = wide * 0.42;
  shape(c, ink(0.2), [[x, y], [x, y - tall], [x + side / 2, y - tall - roof], [x + side, y - tall], [x + side, y]]);
  shape(c, ink(0.3), [[x + side, y], [x + side, y - tall], [x + wide, y - tall], [x + wide, y]]);
  shape(c, ink(0.5), [[x + side / 2, y - tall - roof], [x + wide - side * 0.2, y - tall - roof], [x + wide + s * 0.05, y - tall + s * 0.03], [x + side + s * 0.02, y - tall + s * 0.03]]);
  line(c, 0.55, Math.max(1, s * 0.035), [[x - s * 0.04, y - tall + s * 0.04], [x + side / 2, y - tall - roof], [x + side + s * 0.04, y - tall + s * 0.04]]);
  const chimney = x + wide * 0.72;
  c.fillStyle = ink(0.55);
  c.fillRect(chimney, y - tall - roof * 1.32, s * 0.09, roof * 0.6);
  if (pick(seed + 8) > 0.45) {
    for (let i = 0; i < 6; i++) {
      const p = (t * 0.05 + i / 6) % 1;
      c.fillStyle = ink(0.16 * (1 - p));
      c.beginPath();
      c.arc(chimney + s * 0.05 + p * s * 0.5 + Math.sin(p * 7 + seed) * s * 0.05, y - tall - roof * 1.35 - p * s * 0.75, s * (0.04 + p * 0.13), 0, Math.PI * 2);
      c.fill();
    }
  }
  const panes = [[side * 0.32, 0.72], [side + (wide - side) * 0.16, 0.7], [side + (wide - side) * 0.62, 0.7]];
  panes.forEach(([dx, up], i) => {
    // One window at a time comes on, then fades out again.
    const on = Math.max(0, Math.sin(t * 0.11 + seed * 2.1 + i * 2.4));
    c.fillStyle = paper(0.35 + on * 0.6);
    c.fillRect(x + dx, y - tall * up, s * 0.14, s * 0.17);
    line(c, 0.4, Math.max(1, s * 0.012), [[x + dx + s * 0.07, y - tall * up], [x + dx + s * 0.07, y - tall * up + s * 0.17]]);
  });
  c.fillStyle = ink(0.62);
  c.fillRect(x + side + (wide - side) * 0.4, y - s * 0.27, s * 0.13, s * 0.27);
}

/** A house still in framing: studs, plates and open rafters. */
export function framing(c: Ctx, x: number, y: number, s: number) {
  const w = Math.max(1, s * 0.022);
  const wide = s * 1.7;
  for (let f = 0; f < 2; f++) {
    const top = y - s * 0.46 * (f + 1);
    line(c, 0.62, w * 1.6, [[x, top], [x + wide, top]]);
    for (let i = 0; i <= 10; i++) {
      if (f === 0 && i > 3 && i < 6) continue;
      line(c, 0.5, w, [[x + (wide * i) / 10, top], [x + (wide * i) / 10, top + s * 0.46]]);
    }
  }
  const eave = y - s * 0.92;
  for (let i = 0; i <= 7; i++) {
    const ax = x + (wide * 0.76 * i) / 7;
    line(c, 0.52, w, [[ax - s * 0.06, eave + s * 0.04], [ax + wide * 0.12, eave - s * 0.44], [ax + wide * 0.24 + s * 0.06, eave + s * 0.04]]);
  }
  line(c, 0.62, w * 1.4, [[x + wide * 0.12, eave - s * 0.44], [x + wide * 0.88, eave - s * 0.44]]);
  line(c, 0.4, w, [[x, y], [x + wide * 0.2, y - s * 0.46]]);
}

export function crane(c: Ctx, x: number, y: number, s: number, t: number) {
  const w = Math.max(1, s * 0.011);
  const m = s * 0.032;
  const top = y - s;
  line(c, 0.55, w, [[x - m, y], [x - m, top]]);
  line(c, 0.55, w, [[x + m, y], [x + m, top]]);
  for (let i = 0; i < 16; i++) {
    const a = y - (s * i) / 16;
    const b = y - (s * (i + 1)) / 16;
    line(c, 0.42, w * 0.8, i % 2 ? [[x - m, a], [x + m, b]] : [[x + m, a], [x - m, b]]);
  }
  // The jib turns through a narrow arc, about two minutes there and back.
  const turn = 0.8 + 0.2 * Math.cos(t * 0.05);
  const out = s * 0.92 * turn;
  const back = s * 0.3 * turn;
  line(c, 0.6, w * 1.3, [[x - back, top], [x + out, top]]);
  line(c, 0.5, w, [[x, top - s * 0.055], [x + out * 0.96, top - s * 0.012]]);
  for (let i = 0; i < 18; i++) line(c, 0.4, w * 0.8, [[x + (out * i) / 18, top], [x + (out * (i + 0.5)) / 18, top - s * 0.05 * (1 - i / 19)]]);
  line(c, 0.4, w * 0.8, [[x, top - s * 0.15], [x + out * 0.72, top - s * 0.02]]);
  line(c, 0.4, w * 0.8, [[x, top - s * 0.15], [x - back, top]]);
  line(c, 0.55, w * 1.2, [[x, top], [x, top - s * 0.15]]);
  c.fillStyle = ink(0.6);
  c.fillRect(x - back, top, s * 0.09, s * 0.08);
  c.fillRect(x - m * 1.3, top, m * 2.6, s * 0.06);
  const trolley = x + out * (0.6 + 0.26 * Math.sin(t * 0.07));
  const drop = s * (0.34 + 0.16 * Math.sin(t * 0.09 + 1));
  line(c, 0.45, w * 0.8, [[trolley, top], [trolley, top + drop]]);
  line(c, 0.45, w * 0.8, [[trolley - s * 0.07, top + drop + s * 0.05], [trolley, top + drop], [trolley + s * 0.07, top + drop + s * 0.05]]);
  c.fillStyle = ink(0.6);
  c.fillRect(trolley - s * 0.1, top + drop + s * 0.05, s * 0.2, s * 0.026);
}

export function road(c: Ctx, w: number, h: number, top: number, at: number, t: number) {
  shape(c, paper(0.62), [[at - h * 0.03, top], [at + h * 0.03, top], [at + h * 0.62, h], [at - h * 0.34, h]]);
  for (let i = 0; i < 26; i++) {
    const y = top + (h - top) * pick(i + 60);
    c.fillStyle = ink(0.12 + 0.06 * Math.sin(t * 0.3 + i));
    c.fillRect(pick(i + 90) * w, y, h * (0.1 + pick(i) * 0.3), 1);
  }
}

function row(c: Ctx, w: number, h: number, y: number, s: number, t: number, skip: (x: number) => boolean, seed = 0) {
  let x = -s * 0.4;
  for (let i = seed; x < w; i++) {
    if (!skip(x)) house(c, x, y + pick(i + 40) * s * 0.06, s, i, t);
    else tree(c, x + s * 0.4, y, s * 0.6, 0.26);
    if (pick(i + 70) > 0.5) tree(c, x + s * 1.5, y + s * 0.04, s * (0.5 + pick(i) * 0.4), 0.42);
    x += s * (1.6 + pick(i + 13) * 0.5);
  }
}

const LEAF = "m4890 4430-45-863a95 95 0 0 1 111-98l859 151-116-320a65 65 0 0 1 20-73l941-762-212-99a65 65 0 0 1-34-79l186-572-542 115a65 65 0 0 1-73-38l-105-247-423 454a65 65 0 0 1-111-57l204-1052-327 189a65 65 0 0 1-91-27l-332-652-332 652a65 65 0 0 1-91 27l-327-189 204 1052a65 65 0 0 1-111 57l-423-454-105 247a65 65 0 0 1-73 38l-542-115 186 572a65 65 0 0 1-34 79l-212 99 941 762a65 65 0 0 1 20 73l-116 320 859-151a95 95 0 0 1 111 98l-45 863z";
let cloth: HTMLCanvasElement | null = null;

/** The flag laid flat, drawn once per size. */
function flagCloth(w: number, h: number) {
  if (cloth && cloth.width === w && cloth.height === h) return cloth;
  cloth = document.createElement("canvas");
  cloth.width = w;
  cloth.height = h;
  const c = cloth.getContext("2d");
  if (!c) return null;
  c.fillStyle = ink(0.08);
  c.fillRect(0, 0, w, h);
  c.fillStyle = ink(0.86);
  c.fillRect(0, 0, w / 4, h);
  c.fillRect((w * 3) / 4, 0, w / 4, h);
  c.scale(w / 9600, h / 4800);
  c.fillStyle = "#000";
  c.fill(new Path2D(LEAF));
  return cloth;
}

export const scenes: Record<SceneName, (c: Ctx, w: number, h: number, t: number) => void> = {
  street(c, w, h, t) {
    sky(c, w, h, w * 0.5, h * 0.34, t);
    hills(c, w, h, 0.72, 0.3, 0.12, 1.2);
    hills(c, w, h, 0.76, 0.16, 0.14, 4.1);
    c.fillStyle = ink(0.2);
    c.fillRect(0, h * 0.8, w, h * 0.2);
    road(c, w, h, h * 0.8, w * 0.5, t);
    row(c, w, h, h * 0.84, h * 0.3, t, (x) => Math.abs(x + h * 0.2 - w * 0.5) < h * 0.34);
  },
  site(c, w, h, t) {
    sky(c, w, h, w * 0.42, h * 0.3, t);
    hills(c, w, h, 0.8, 0.26, 0.12, 2.6);
    crane(c, w * 0.8, h * 0.9, h * 0.74, t);
    if (w > h * 3) crane(c, w * 0.13, h * 0.88, h * 0.52, t + 40);
    c.fillStyle = ink(0.22);
    c.fillRect(0, h * 0.86, w, h * 0.14);
    framing(c, Math.min(w * 0.52, w * 0.8 - h * 0.7), h * 0.9, h * 0.33);
    row(c, w * 0.42, h, h * 0.9, h * 0.24, t, () => false, 5);
    road(c, w, h, h * 0.9, w * 0.46, t);
  },
  valley(c, w, h, t) {
    sky(c, w, h, w * 0.5, h * 0.22, t);
    hills(c, w, h, 0.56, 0.3, 0.1, 0.4);
    hills(c, w, h, 0.66, 0.22, 0.12, 3.3);
    shape(c, ink(0.24), [[0, h * 0.3], [w * 0.08, h * 0.24], [w * 0.17, h * 0.44], [w * 0.3, h * 0.7], [w * 0.42, h], [0, h]]);
    shape(c, ink(0.24), [[w, h * 0.22], [w * 0.93, h * 0.36], [w * 0.8, h * 0.62], [w * 0.6, h], [w, h]]);
    // The river widens toward us; its surface is the only thing that moves quickly.
    shape(c, paper(0.8), [[w * 0.5, h * 0.6], [w * 0.515, h * 0.6], [w * 0.47, h * 0.74], [w * 0.57, h], [w * 0.4, h], [w * 0.445, h * 0.76]]);
    for (let i = 0; i < 22; i++) {
      const y = h * (0.64 + 0.36 * pick(i + 3));
      c.fillStyle = ink(0.16 + 0.12 * Math.sin(t * 0.5 + i * 1.7));
      c.fillRect(w * (0.43 + pick(i + 12) * 0.08), y, h * 0.09, 1);
    }
    house(c, w * 0.7, h * 0.68, h * 0.22, 2, t);
    house(c, w * 0.22, h * 0.72, h * 0.16, 5, t);
    for (let i = 0; i < 26; i++) {
      const left = i % 2 === 0;
      const x = left ? pick(i) * w * 0.34 : w * (0.64 + pick(i) * 0.36);
      tree(c, x, h * (0.76 + pick(i + 50) * 0.26), h * (0.12 + pick(i + 5) * 0.1), 0.34);
    }
  },
  /** A small ball with the light going round it. */
  orb(c, w, h, t) {
    const r = Math.min(w, h) * 0.46;
    const lx = w / 2 + Math.cos(t * 0.9) * r * 0.5;
    const ly = h / 2 + Math.sin(t * 0.9) * r * 0.5;
    const g = c.createRadialGradient(lx, ly, r * 0.1, w / 2, h / 2, r * 1.15);
    g.addColorStop(0, ink(0.08));
    g.addColorStop(0.55, ink(0.6));
    g.addColorStop(1, ink(1));
    c.fillStyle = g;
    c.beginPath();
    c.arc(w / 2, h / 2, r, 0, Math.PI * 2);
    c.fill();
  },
  /** The Canadian flag in a light wind. */
  flag(c, w, h, t) {
    const flat = flagCloth(Math.round(w * 0.92), Math.round(h * 0.78));
    if (!flat) return;
    const { width: fw, height: fh } = flat;
    for (let x = 0; x < fw; x++) {
      const u = x / fw;
      const wave = Math.sin(u * 7 - t * 1.6);
      const y = h * 0.11 + wave * h * 0.08 * u;
      c.drawImage(flat, x, 0, 1, fh, x, y, 1, fh);
      // Folds that face away from the light carry more ink; the lit ones break into dots.
      const shade = Math.cos(u * 7 - t * 1.6);
      c.fillStyle = shade > 0 ? ink(0.2 * shade * u) : paper(-0.42 * shade * (0.35 + u));
      c.fillRect(x, y, 1, fh);
    }
  },
  /** Photos pegged to a line across the valley, each stirring a little in the wind. */
  prints(c, w, h, t) {
    sky(c, w, h, w * 0.5, h * 0.2, t);
    hills(c, w, h, 0.86, 0.24, 0.12, 2.2);
    hills(c, w, h, 0.98, 0.18, 0.16, 5.1);
    const ph = h * 0.56;
    const pw = ph * 1.3;
    const step = pw * 1.28;
    const n = Math.max(1, Math.floor((w + step * 0.6) / step));
    const left = (w - (n - 1) * step) / 2;
    const rope = (x: number) => h * 0.13 + Math.sin(((x - left) / step + 0.5) * Math.PI) ** 2 * h * 0.035;
    const pts: [number, number][] = [];
    for (let x = 0; x <= w + 3; x += 3) pts.push([x, rope(x)]);
    line(c, 0.6, 1, pts);
    const views = [scenes.valley, scenes.site, scenes.street, scenes.rooftops];
    for (let i = 0; i < n; i++) {
      const x = left + i * step;
      c.save();
      c.translate(x, rope(x));
      c.rotate((pick(i + 4) - 0.5) * 0.07 + Math.sin(t * 0.7 + i * 1.9) * 0.018);
      c.fillStyle = ink(0.3);
      c.fillRect(-pw / 2 + 2, h * 0.03 + 2, pw, ph);
      c.fillStyle = "#fff";
      c.fillRect(-pw / 2, h * 0.03, pw, ph);
      c.strokeStyle = ink(0.7);
      c.lineWidth = 1;
      c.strokeRect(-pw / 2, h * 0.03, pw, ph);
      const m = ph * 0.07;
      c.beginPath();
      c.rect(-pw / 2 + m, h * 0.03 + m, pw - m * 2, ph - m * 3);
      c.clip();
      c.translate(-pw / 2 + m, h * 0.03 + m);
      views[i % views.length](c, pw - m * 2, ph - m * 3, t);
      c.fillStyle = ink(0.08);
      c.fillRect(0, 0, pw, ph);
      c.restore();
      c.fillStyle = ink(0.75);
      for (const side of [-0.3, 0.3]) c.fillRect(x + side * pw - 1, rope(x) - h * 0.02, 2, h * 0.09);
    }
  },
  rooftops(c, w, h, t) {
    sky(c, w, h, w * 0.5, 0, t);
    row(c, w, h, h * 1.06, h * 0.62, t, () => false, 11);
  },
};
