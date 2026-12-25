"use client";

import { useEffect, useRef } from "react";

const FACE = 'italic 700 72px "Pace Serif", Georgia, "Times New Roman", serif';

/* One display word, pixelated, as the brand kit reserves the effect. */
export function PixelWord({ text }: { text: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;

    const draw = () => {
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      probe.font = FACE;
      const textW = Math.ceil(probe.measureText(text).width);
      const cssW = textW + 8;
      const cssH = 88;
      const scale = 3;
      const small = document.createElement("canvas");
      small.width = Math.max(8, Math.ceil(cssW / scale));
      small.height = Math.max(8, Math.ceil(cssH / scale));
      const sctx = small.getContext("2d");
      const ctx = el.getContext("2d");
      if (!sctx || !ctx) return;
      sctx.clearRect(0, 0, small.width, small.height);
      sctx.font = `italic 700 ${Math.round(small.height * 0.78)}px "Pace Serif", Georgia, "Times New Roman", serif`;
      sctx.textBaseline = "alphabetic";
      const dark = document.documentElement.classList.contains("dark");
      const grad = sctx.createLinearGradient(0, 0, small.width, 0);
      grad.addColorStop(0, dark ? "#f0c2b8" : "#3a2420");
      grad.addColorStop(0.55, dark ? "#ff6a52" : "#a33a28");
      grad.addColorStop(1, "#FF391A");
      sctx.fillStyle = grad;
      sctx.fillText(text, 1, small.height * 0.82);
      el.width = small.width * scale;
      el.height = small.height * scale;
      el.style.width = `${cssW}px`;
      el.style.height = `${cssH}px`;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(small, 0, 0, el.width, el.height);
      el.dataset.ready = "true";
    };

    draw();
    document.fonts?.load(FACE).then(draw);
    document.fonts?.ready.then(draw);
    const observer = new MutationObserver(draw);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [text]);

  return (
    <span className="pixel-word">
      <span className="pixel-word__fallback">{text}</span>
      <canvas ref={canvas} aria-hidden />
    </span>
  );
}
