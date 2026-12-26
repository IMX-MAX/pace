"use client";

import { useEffect, useRef } from "react";
import type { JobArt } from "@/lib/job-art";
import { drawJob } from "./job-scenes";
import { type SceneName, scenes } from "./scenes";

/* 8x8 ordered dither. One cell is two CSS pixels, so greys break into the dots and crosshatch
   of an old halftone plate. */
const BAYER = (() => {
  let m = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const next = Array.from({ length: n * 2 }, () => new Array<number>(n * 2).fill(0));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    m = next;
  }
  return m.flat().map((v) => (v + 0.5) / 64);
})();

const CELL = 2;
const FRAME_MS = 140;

type DitherSceneProps = {
  /** One of the set drawings, or a job's own. */
  scene: SceneName | JobArt;
  className?: string;
  /** An ellipse of clear paper for content to sit in: centre x, y and radii, as shares of the box. */
  clear?: [number, number, number, number];
  /** Dot size in CSS pixels. Small drawings need finer dots. */
  cell?: number;
};

/** A quiet, slow drawing behind content. Its ink is the element's text colour. Decorative only. */
export function DitherScene({ scene, className = "", clear, cell = CELL }: DitherSceneProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const hole = clear?.join(" ") ?? "";
  // A string, so a new object with the same drawing in it doesn't restart the canvas.
  const what = typeof scene === "string" ? scene : JSON.stringify(scene);

  useEffect(() => {
    const canvas = ref.current;
    const out = canvas?.getContext("2d");
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!canvas || !out || !pen) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const [hx, hy, rx, ry] = hole ? hole.split(" ").map(Number) : [0, 0, 0, 0];
    let mask: Float32Array | null = null;
    let timer = 0;
    let seen = false;
    let t = 30;

    const draw = () => {
      const { width: w, height: h } = canvas;
      if (!w || !h) return;
      pen.fillStyle = "#fff";
      pen.fillRect(0, 0, w, h);
      if (what.startsWith("{")) drawJob(pen, w, h, t, JSON.parse(what) as JobArt);
      else scenes[what as SceneName](pen, w, h, t);
      const grey = pen.getImageData(0, 0, w, h).data;
      const img = out.createImageData(w, h);
      const px = new Uint32Array(img.data.buffer);
      const [r, g, b] = (getComputedStyle(canvas).color.match(/[\d.]+/g) ?? ["25", "25", "24"]).map(Number);
      const on = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
      for (let y = 0, i = 0; y < h; y++)
        for (let x = 0; x < w; x++, i++) {
          const density = (1 - grey[i * 4] / 255) * (mask ? mask[i] : 1);
          if (density > BAYER[(y & 7) * 8 + (x & 7)]) px[i] = on;
        }
      out.putImageData(img, 0, 0);
    };

    const size = () => {
      const box = canvas.getBoundingClientRect();
      const w = Math.round(box.width / cell);
      const h = Math.round(box.height / cell);
      // The pen is new on every mount while the canvas can outlive one: a page kept alive and shown again
      // comes back at its old size. So the pen's size, not the canvas's, says whether there's work to do.
      if (!w || !h || (w === pen.canvas.width && h === pen.canvas.height && w === canvas.width && h === canvas.height)) return;
      canvas.width = pen.canvas.width = w;
      canvas.height = pen.canvas.height = h;
      mask = null;
      if (rx) {
        mask = new Float32Array(w * h);
        // On a phone the same words fill the whole width, so the clearing never gets narrower than they are.
        const reach = Math.max(rx, 290 / w);
        for (let y = 0, i = 0; y < h; y++)
          for (let x = 0; x < w; x++, i++) {
            const d = Math.hypot((x / w - hx) / reach, (y / h - hy) / ry);
            mask[i] = Math.min(1, Math.max(0, (d - 0.72) / 0.6));
          }
      }
      draw();
    };

    const run = () => {
      window.clearInterval(timer);
      timer = 0;
      if (!seen || still.matches || document.hidden) return;
      timer = window.setInterval(() => {
        t += FRAME_MS / 1000;
        draw();
      }, FRAME_MS);
    };

    const resize = new ResizeObserver(size);
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      run();
    });
    const theme = new MutationObserver(draw);
    resize.observe(canvas);
    view.observe(canvas);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    document.addEventListener("visibilitychange", run);
    still.addEventListener("change", run);
    size();
    return () => {
      window.clearInterval(timer);
      resize.disconnect();
      view.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", run);
      still.removeEventListener("change", run);
    };
  }, [what, hole, cell]);

  return <canvas ref={ref} className={`dither ${className}`} aria-hidden />;
}
