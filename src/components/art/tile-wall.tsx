"use client";

import { useEffect, useRef } from "react";

/* A herringbone tile wall, the way a tiler would leave it part way through: bare at one corner, laid at the other.
   It lays itself once when it comes into view, then single tiles change colour now and then. Decorative only. */

type Wall = {
  /** Tile width in CSS pixels. Tiles are three times as long. */
  tile: number;
  /** How well covered the wall is at a point, from bare (0 or less) to finished (1). `u` and `v` run 0 to 1. */
  laid: (u: number, v: number, narrow: boolean) => number;
  /** No ink tiles, so ink type can sit on it. */
  light?: boolean;
};

const walls = {
  /** Behind the homepage opening. Keeps clear of the headline. */
  open: { tile: 34, laid: (u, v, narrow) => (narrow ? (v - 0.36) * 3.4 : (v / 0.8 + u / 0.8 - 1) * 1.7) },
  /** Around the lit frame on inner pages. */
  frame: { tile: 30, laid: (u, v) => (v * 0.9 + u * 0.8 - 0.5) * 1.9 },
  /** A tall panel beside a form. */
  panel: { tile: 44, laid: (u, v) => (v * 1.15 + u * 0.45 - 0.42) * 1.9 },
  /** A band along the foot of the page. */
  floor: { tile: 34, laid: (_, v) => v * 2.1 - 0.12 },
  /** Behind a price. */
  card: { tile: 17, laid: (u, v) => (u * 1.6 + v * 0.35 - 1.42) * 2, light: true },
} satisfies Record<string, Wall>;

type Rgb = [number, number, number];
const SIGNAL: Rgb[] = [[255, 57, 26], [255, 57, 26], [255, 57, 26], [255, 82, 54], [240, 47, 17], [255, 104, 78]];
const PALE: Rgb[] = [[252, 252, 250], [232, 232, 227], [255, 196, 184], [210, 210, 205]];
const PALE_DARK: Rgb[] = [[42, 42, 39], [58, 58, 54], [92, 34, 24], [34, 34, 32]];
const INK: Rgb = [25, 25, 24];
const INK_DARK: Rgb = [242, 242, 239];

const LAY_MS = 1300;
const SET_MS = 260;
const TURN_MS = 1400;
/* One tile in this many is mid-change at any moment. */
const QUIET = 26;

type Tile = { x: number; y: number; down: boolean; cover: number; at: number; tone: Rgb; from?: Rgb; since: number };

/** Repeatable noise, so a wall looks the same every time it is laid. */
const noise = (x: number, y: number, k = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

function pick(cover: number, r: number, dark: boolean, light?: boolean): Rgb {
  const pale = dark ? PALE_DARK : PALE;
  if (r > 0.94 && cover > 0.3 && !light) return dark ? INK_DARK : INK;
  // The wall warms up from bare grout to signal.
  const share = Math.min(0.88, 0.2 + cover * 0.8);
  const from = r / 0.94;
  return from < share ? SIGNAL[Math.floor((from / share) * SIGNAL.length) % SIGNAL.length] : pale[Math.floor(((from - share) / (1 - share)) * pale.length) % pale.length];
}

export function TileWall({ wall = "open" }: { wall?: keyof typeof walls }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const { tile, laid, light }: Wall = walls[wall];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const long = 3;
    let tiles: Tile[] = [];
    let w = 0;
    let h = 0;
    let dpr = 1;
    let start = 0;
    let done = false;
    let seen = false;
    let frame = 0;
    let last = 0;
    const isDark = () => document.documentElement.classList.contains("dark");

    const build = () => {
      const dark = isDark();
      const narrow = w < 700;
      const r = Math.SQRT1_2;
      const reach = Math.ceil((w + h) / tile);
      const out: Tile[] = [];
      for (let y = -reach; y <= reach; y++)
        for (let x = -reach; x <= reach; x++) {
          const step = (((x - y) % (long * 2)) + long * 2) % (long * 2);
          const down = step === long * 2 - 1;
          if (step !== 0 && !down) continue;
          const cx = (x + (down ? 0.5 : long / 2)) * tile;
          const cy = (y + (down ? long / 2 : 0.5)) * tile;
          const sx = (cx - cy) * r;
          const sy = (cx + cy) * r;
          if (sx < -tile * 2 || sy < -tile * 2 || sx > w + tile * 2 || sy > h + tile * 2) continue;
          const cover = laid(sx / w, sy / h, narrow);
          if (noise(x, y, down ? 1 : 0) >= cover) continue;
          const at = Math.max(0, 1 - Math.min(1, cover)) * 0.7 + noise(x, y, 3) * 0.3;
          out.push({ x, y, down, cover, at, tone: pick(cover, noise(x, y, 5), dark, light), since: 0 });
        }
      tiles = out;
    };

    const paint = (t: Tile, [r, g, b]: Rgb, grow: number) => {
      const lw = (t.down ? 1 : long) * tile;
      const lh = (t.down ? long : 1) * tile;
      const x = t.x * tile;
      const y = t.y * tile;
      const gap = tile * 0.05 + ((1 - grow) * tile) / 3;
      const block = (inset: number, alpha: number) => {
        pen.globalAlpha = alpha * grow;
        pen.beginPath();
        pen.roundRect(x + inset, y + inset, lw - inset * 2, lh - inset * 2, tile * 0.24 - (inset - gap) * 0.5);
        pen.fill();
      };
      pen.clearRect(x, y, lw, lh);
      // The edge fades out over a few steps, so no tile ends in a hard line.
      pen.fillStyle = `rgb(${r} ${g} ${b})`;
      const feather = tile * 0.028;
      block(gap, 0.22);
      block(gap + feather, 0.4);
      block(gap + feather * 2, 0.6);
      block(gap + feather * 3, 1);
      // Glaze: lit along the upper side, a touch deeper along the lower.
      const glaze = t.down ? pen.createLinearGradient(x + lw, 0, x, 0) : pen.createLinearGradient(0, y, 0, y + lh);
      glaze.addColorStop(0, "rgb(255 255 255 / 0.2)");
      glaze.addColorStop(0.45, "rgb(255 255 255 / 0)");
      glaze.addColorStop(1, "rgb(25 25 24 / 0.08)");
      pen.fillStyle = glaze;
      block(gap + feather * 2, 1);
      pen.globalAlpha = 1;
    };
    const place = () => pen.setTransform(dpr * Math.SQRT1_2, dpr * Math.SQRT1_2, -dpr * Math.SQRT1_2, dpr * Math.SQRT1_2, 0, 0);

    const all = (t: number) => {
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, canvas.width, canvas.height);
      place();
      for (const tl of tiles) {
        const p = done ? 1 : Math.min(1, (t - start - tl.at * (LAY_MS - SET_MS)) / SET_MS);
        if (p > 0) paint(tl, tl.tone, 1 - (1 - p) ** 3);
      }
    };

    /* Only the tiles that are changing get repainted. */
    const turn = (now: number) => {
      const busy = tiles.filter((t) => t.from);
      if (tiles.length && busy.length < tiles.length / QUIET) {
        const t = tiles[Math.floor(Math.random() * tiles.length)];
        if (!t.from) Object.assign(t, { from: t.tone, tone: pick(t.cover, Math.random(), isDark(), light), since: now });
      }
      for (const t of busy) {
        const p = Math.min(1, (now - t.since) / TURN_MS);
        const e = p * p * (3 - 2 * p);
        const from = t.from!;
        paint(t, t.tone.map((c, i) => Math.round(from[i] + (c - from[i]) * e)) as Rgb, 1);
        if (p === 1) t.from = undefined;
      }
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (done && now - last < 66) return;
      last = now;
      if (done) return turn(now);
      start ||= now;
      if (now - start >= LAY_MS) done = true;
      all(now);
    };

    const run = () => {
      cancelAnimationFrame(frame);
      if (still.matches) {
        done = true;
        all(0);
      } else if (seen && !document.hidden) frame = requestAnimationFrame(tick);
    };

    const refresh = () => {
      build();
      all(performance.now());
    };
    const size = () => {
      if (canvas.clientWidth === w && canvas.clientHeight === h) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      if (w && h) refresh();
    };

    const resize = new ResizeObserver(size);
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    const theme = new MutationObserver(refresh);
    size();
    resize.observe(canvas);
    view.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", run);
    still.addEventListener("change", run);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      view.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", run);
      still.removeEventListener("change", run);
    };
  }, [wall]);

  return <canvas ref={ref} className="tilewall" aria-hidden />;
}
