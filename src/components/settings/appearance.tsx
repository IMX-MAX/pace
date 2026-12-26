"use client";

import { useSyncExternalStore } from "react";
import { Segmented } from "@/components/ui/segmented";
import { onThemeChange, readTheme, setTheme, type ThemeChoice } from "@/lib/theme";

const OPTIONS: { value: ThemeChoice; label: string }[] = [
  { value: "system", label: "Match device" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

/** Light or dark, for this device only. It applies at once, so there is nothing to save. */
export function Appearance() {
  const theme = useSyncExternalStore(onThemeChange, readTheme, () => "system" as const);
  return (
    <section className="card settings-card rise">
      <div className="settings-card__head">
        <h3>Appearance</h3>
        <p className="t-label muted">Only on this device.</p>
      </div>
      <div className="settings-card__body">
        <div className="field">
          <span className="field__label">Theme</span>
          <Segmented label="Theme" className="self-start" value={theme} onChange={setTheme} options={OPTIONS} />
        </div>
      </div>
    </section>
  );
}
