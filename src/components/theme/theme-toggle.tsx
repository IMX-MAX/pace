"use client";

import { IconMoonFilled, IconSunFilled } from "@/lib/icons";
import { toggleTheme } from "@/lib/theme";

export function ThemeToggle({ className = "icon-btn" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={toggleTheme} aria-label="Toggle light and dark mode">
      <IconMoonFilled className="ti dark:hidden" size={16} aria-hidden />
      <IconSunFilled className="ti hidden dark:block" size={16} aria-hidden />
    </button>
  );
}
