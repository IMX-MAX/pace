"use client";

import { useEffect, useRef } from "react";

const FAMILY = '"Pace Serif", Georgia, "Times New Roman", serif';

/* One display word, pixelated, as the brand kit reserves the effect. */
export function PixelWord({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;

    const draw = () => {
      const host = el.closest("h1") ?? el.parentElement;
      const fontSize = host ? parseFloat(getComputedStyle(host).fontSize) : 72;
      const face = `italic 400 ${Math.round(fontSize)}px ${FAMILY}`;
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      probe.font = face;
      const metrics = probe.measureText(text);
      const cssW = Math.ceil(metrics.width) + Math.ceil(fontSize * 0.12);
      const cssH = Math.ceil(fontSize * 1.15);
      const scale = 2;
      const small = document.createElement("canvas");
      small.width = Math.max(8, Math.ceil(cssW / scale));
      small.height = Math.max(8, Math.ceil(cssH / scale));
      const sctx = small.getContext("2d");
      const ctx = el.getContext("2d");
      if (!sctx || !ctx) return;
      sctx.clearRect(0, 0, small.width, small.height);
      sctx.font = `italic 400 ${Math.max(8, Math.round((fontSize / scale) * 0.92))}px ${FAMILY}`;
      sctx.textBaseline = "alphabetic";
      const dark = document.documentElement.classList.contains("dark");
      const grad = sctx.createLinearGradient(0, 0, small.width, 0);
      grad.addColorStop(0, dark ? "#f0c2b8" : "#3a2420");
      grad.addColorStop(0.55, dark ? "#ff6a52" : "#a33a28");
      grad.addColorStop(1, "#FF391A");
      sctx.fillStyle = grad;
      const baseline = small.height * 0.78;
      sctx.fillText(text, 1, baseline);
      el.width = small.width * scale;
      el.height = small.height * scale;
      el.style.width = `${cssW}px`;
      el.style.height = `${cssH}px`;
      el.style.verticalAlign = `${Math.round(cssH - baseline * scale - fontSize * 0.02)}px`;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(small, 0, 0, el.width, el.height);
      el.dataset.ready = "true";
    };

    draw();
    document.fonts?.load(`italic 400 72px ${FAMILY}`).then(draw);
    document.fonts?.ready.then(draw);
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const resize = new ResizeObserver(draw);
    if (el.parentElement) resize.observe(el.parentElement);
    window.addEventListener("resize", draw);
    return () => {
      observer.disconnect();
      resize.disconnect();
      window.removeEventListener("resize", draw);
    };
  }, [text]);

  return (
    <span className="pixel-word">
      <span className="pixel-word__fallback">{text}</span>
      <canvas ref={canvas} aria-hidden />
    </span>
  );
}
