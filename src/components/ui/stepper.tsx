"use client";

import { IconMinus, IconPlus } from "@/lib/icons";
import { useState } from "react";

type StepperProps = { name: string; defaultValue?: number; min: number; max: number; "aria-label"?: string; unit?: string; step?: number };

/** Whole-number field with − and + buttons, in place of the native number spinner. */
export function Stepper({ name, defaultValue = 0, min, max, unit, step = 1, ...rest }: StepperProps) {
  const [text, setText] = useState(String(defaultValue));
  const clamp = (n: number) => Math.min(max, Math.max(min, Number.isFinite(n) ? Math.round(n) : 0));
  const value = clamp(Number(text));
  const bump = (d: number) => setText(String(clamp(value + d)));

  return (
    <div className="stepper">
      <button type="button" className="stepper__btn" aria-label="Decrease" disabled={value <= min} onClick={() => bump(-step)}>
        <IconMinus className="ti" size={14} aria-hidden />
      </button>
      <input
        className="input num stepper__input"
        name={name}
        inputMode="numeric"
        value={text}
        aria-label={rest["aria-label"]}
        onChange={(e) => setText(e.target.value.replace(/[^\d.-]/g, ""))}
        onBlur={() => setText(String(value))}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            bump(e.key === "ArrowUp" ? 1 : -1);
          }
        }}
      />
      {unit && <span className="stepper__unit">{unit}</span>}
      <button type="button" className="stepper__btn" aria-label="Increase" disabled={value >= max} onClick={() => bump(step)}>
        <IconPlus className="ti" size={14} aria-hidden />
      </button>
    </div>
  );
}
