"use client";

import { type CSSProperties, useState } from "react";
import { BrandClientFrame } from "@/components/portal/brand-frame";
import { ColorPicker } from "@/components/ui/color-picker";
import { Segmented } from "@/components/ui/segmented";
import { BRAND_CHOICES, type BrandKey, type BrandStyle } from "@/content/branding";

const SWATCHES = ["#FF391A", "#C8102E", "#E8731C", "#E5A50A", "#3F8F7A", "#1F6F43", "#5B7DB1", "#1D3F8B", "#7A6BB5", "#B05B6E", "#B7794A", "#4A4A4A", "#191918"];

function Swatches({ name, label, value, fallback, onChange }: { name: string; label: string; value: string; fallback: string; onChange: (v: string) => void }) {
  return (
    <div className="color-field" role="radiogroup" aria-label={label}>
      <input type="hidden" name={name} value={value} />
      {SWATCHES.map((c) => (
        <button key={c} type="button" role="radio" aria-checked={value.toLowerCase() === c.toLowerCase()} aria-label={c} className="swatch" style={{ background: c }} onClick={() => onChange(c)} />
      ))}
      <ColorPicker value={value} onChange={onChange} active={Boolean(value) && !SWATCHES.some((c) => c.toLowerCase() === value.toLowerCase())} />
      {value && <button type="button" className="btn btn--ghost btn--xs" onClick={() => onChange("")}>{fallback}</button>}
    </div>
  );
}

/** Every client-link style choice, with a small link that changes as you pick. */
export function BrandStudio({ orgName, color: savedColor, style: saved }: { orgName: string; color: string | null; style: BrandStyle }) {
  const [color, setColor] = useState(savedColor ?? "");
  const [style, setStyle] = useState(saved);
  const set = (key: keyof BrandStyle) => (value: string) => setStyle((s) => ({ ...s, [key]: value }));

  return (
    <div className="studio">
      <div className="studio__controls">
        <div className="field">
          <span className="field__label">Brand colour</span>
          <Swatches name="brandColor" label="Brand colour" value={color} fallback="Use default" onChange={setColor} />
          <span className="field__hint">Progress, highlights and links on the client link.</span>
        </div>
        <div className="field">
          <span className="field__label">Header colour</span>
          <Swatches name="brandHeaderColor" label="Header colour" value={style.brandHeaderColor} fallback="Match brand" onChange={set("brandHeaderColor")} />
          <span className="field__hint">Fills the header when it is set to Colour band.</span>
        </div>
        {(Object.keys(BRAND_CHOICES) as BrandKey[]).map((key) => {
          const c = BRAND_CHOICES[key];
          return (
            <div className="field" key={key}>
              <span className="field__label">{c.label}</span>
              <input type="hidden" name={key} value={style[key]} />
              <Segmented label={c.label} className="self-start studio__seg" value={style[key]} onChange={set(key)} options={c.options.map(([value, label]) => ({ value, label }))} />
              <span className="field__hint">{c.hint}</span>
            </div>
          );
        })}
        <label className="field">
          <span className="field__label">Tagline</span>
          <input className="input" name="brandTagline" maxLength={80} value={style.brandTagline} onChange={(e) => set("brandTagline")(e.target.value)} placeholder="Licensed and insured since 2009" />
          <span className="field__hint">Shown under your company name.</span>
        </label>
      </div>
      <div className="studio__preview" aria-label="Preview of your client link">
        <span className="insp-label">What your client sees</span>
        <BrandClientFrame color={color} style={style} className="studio__frame">
          <div className="studio__bar">
            <span className="client__mark">{orgName.slice(0, 2).toUpperCase()}</span>
            <div style={{ minWidth: 0 }}>
              <div className="t-ui truncate">{orgName}</div>
              <div className="t-caption muted truncate">{style.brandTagline || "41 Linden Ave"}</div>
            </div>
          </div>
          <div className="studio__body">
            <div className="card client__hero">
              <div className="client__scene" aria-hidden />
              <span className="t-caption muted">Kitchen refresh</span>
              <h1 style={{ margin: 0 } as CSSProperties}>Hi Maria, tile is underway.</h1>
              <div className="meter meter--primary"><span style={{ width: "62%" }} /></div>
            </div>
            <div className="card studio__card">
              <span className="t-ui">Two extra island outlets · +$420</span>
              <span className="btn btn--primary btn--sm">Approve</span>
            </div>
          </div>
        </BrandClientFrame>
      </div>
    </div>
  );
}
