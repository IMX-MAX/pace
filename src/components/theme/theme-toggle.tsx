"use client";

import { toggleTheme } from "@/lib/theme";

/** A quiet text link for page feet. In the app the choice lives in Settings, under Preferences. */
export function ThemeToggle() {
  return (
    <button type="button" className="theme-link" onClick={toggleTheme}>
      <span className="dark:hidden">Dark mode</span>
      <span className="hidden dark:inline">Light mode</span>
    </button>
  );
}
