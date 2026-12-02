"use client";

import { useState } from "react";
import { ColorPicker } from "@/components/ui/color-picker";

const SWATCHES = ["#909CC2", "#5B7DB1", "#3F8F7A", "#B7794A", "#B05B6E", "#7A6BB5", "#4A4A4A"];

/** Brand color picker: kit swatches plus a custom color. Empty means Pace's default. */
export function ColorField({ defaultValue }: { defaultValue: string | null }) {
  const [color, setColor] = useState(defaultValue ?? "");
  return (
    <div className="color-field" role="radiogroup" aria-label="Brand color">
      <input type="hidden" name="brandColor" value={color} />
      {SWATCHES.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={color.toLowerCase() === c.toLowerCase()} aria-label={c} className="swatch" style={{ background: c }} onClick={() => setColor(c)} />
      ))}
      <ColorPicker value={color} onChange={setColor} active={Boolean(color) && !SWATCHES.some((c) => c.toLowerCase() === color.toLowerCase())} />
      {color && <button type="button" className="btn btn--ghost btn--xs" onClick={() => setColor("")}>Use default</button>}
    </div>
  );
}
