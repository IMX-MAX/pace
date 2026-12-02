"use client";

import { JOB_COLORS } from "@/content/job-colors";
import { IconCheck } from "@/lib/icons";

/** Radio row of color swatches. An empty value means no tint. */
export function ColorSwatches({ value, onChange, name, label = "Color" }: { value: string; onChange: (key: string) => void; name?: string; label?: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {name && <input type="hidden" name={name} value={value} />}
      <button type="button" role="radio" aria-checked={!value} className="swatch swatch--none" onClick={() => onChange("")} data-tip="No color" aria-label="No color" />
      {JOB_COLORS.map((c) => (
        <button key={c.key} type="button" role="radio" aria-checked={value === c.key} className="swatch" style={{ "--sw": c.hex } as React.CSSProperties} onClick={() => onChange(c.key)} data-tip={c.label} aria-label={c.label}>
          {value === c.key && <IconCheck className="ti" size={12} aria-hidden />}
        </button>
      ))}
    </div>
  );
}
