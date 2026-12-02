"use client";

import { type KeyboardEvent, type PointerEvent, useState } from "react";
import { createPortal } from "react-dom";
import { usePopover } from "@/lib/use-popover";

type HSV = { h: number; s: number; v: number };

function toHex({ h, s, v }: HSV) {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))));
  };
  return `#${[f(5), f(3), f(1)].map((c) => c.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function toHsv(hex: string): HSV {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (h * 60 + 360) % 360, s: max ? d / max : 0, v: max };
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const HEX = /^#[0-9a-f]{6}$/i;

/** A custom-color swatch that opens the kit's picker: saturation field, hue rail and hex entry. */
export function ColorPicker({ value, onChange, active }: { value: string; onChange: (hex: string) => void; active: boolean }) {
  const { open, setOpen, trigger, menu, pos, mounted } = usePopover(232);
  const [hsv, setHsv] = useState<HSV>({ h: 228, s: 0.26, v: 0.76 });
  const [hex, setHex] = useState(value || "#909CC2");

  function set(next: HSV) {
    setHsv(next);
    const h = toHex(next);
    setHex(h);
    onChange(h);
  }

  function drag(e: PointerEvent<HTMLDivElement>, apply: (x: number, y: number) => void) {
    if (e.type === "pointerdown") e.currentTarget.setPointerCapture(e.pointerId);
    else if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const r = e.currentTarget.getBoundingClientRect();
    apply(clamp01((e.clientX - r.left) / r.width), clamp01((e.clientY - r.top) / r.height));
  }

  const field = (e: PointerEvent<HTMLDivElement>) => drag(e, (x, y) => set({ ...hsv, s: x, v: 1 - y }));
  const rail = (e: PointerEvent<HTMLDivElement>) => drag(e, (x) => set({ ...hsv, h: x * 360 }));
  const keys = (e: KeyboardEvent, map: Record<string, Partial<HSV>>) => {
    const d = map[e.key];
    if (!d) return;
    e.preventDefault();
    set({ h: (hsv.h + (d.h ?? 0) + 360) % 360, s: clamp01(hsv.s + (d.s ?? 0)), v: clamp01(hsv.v + (d.v ?? 0)) });
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        role="radio"
        aria-checked={active}
        aria-label="Custom color"
        className="swatch swatch--custom"
        style={active ? { background: value } : undefined}
        onClick={() => {
          if (!open && HEX.test(value)) {
            setHsv(toHsv(value));
            setHex(value.toUpperCase());
          }
          setOpen(!open);
        }}
      />
      {mounted &&
        createPortal(
          <div ref={menu} className="menu colorpick" role="dialog" aria-label="Custom color" style={pos} data-open={open ? "" : undefined}>
            <div
              className="colorpick__field"
              style={{ background: `hsl(${hsv.h} 100% 50%)` }}
              role="slider"
              tabIndex={0}
              aria-label="Saturation and brightness"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(hsv.s * 100)}
              aria-valuetext={hex}
              onPointerDown={field}
              onPointerMove={field}
              onKeyDown={(e) => keys(e, { ArrowLeft: { s: -0.02 }, ArrowRight: { s: 0.02 }, ArrowUp: { v: 0.02 }, ArrowDown: { v: -0.02 } })}
            >
              <span className="colorpick__knob" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
            </div>
            <div
              className="colorpick__rail"
              role="slider"
              tabIndex={0}
              aria-label="Hue"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              onPointerDown={rail}
              onPointerMove={rail}
              onKeyDown={(e) => keys(e, { ArrowLeft: { h: -4 }, ArrowRight: { h: 4 } })}
            >
              <span className="colorpick__knob" style={{ left: `${(hsv.h / 360) * 100}%`, top: "50%", background: `hsl(${hsv.h} 100% 50%)` }} />
            </div>
            <div className="colorpick__row">
              <span className="colorpick__chip" style={{ background: hex }} aria-hidden />
              <input
                className="input num"
                value={hex}
                maxLength={7}
                aria-label="Hex color"
                onChange={(e) => {
                  const next = `#${e.target.value.replace(/[^0-9a-f]/gi, "").slice(0, 6)}`.toUpperCase();
                  setHex(next);
                  if (!HEX.test(next)) return;
                  setHsv(toHsv(next));
                  onChange(next);
                }}
              />
              <button type="button" className="btn btn--primary btn--xs" onClick={() => setOpen(false)}>Done</button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
