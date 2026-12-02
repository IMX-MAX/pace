"use client";

import { IconMoonFilled, IconSunFilled } from "@tabler/icons-react";

export function ThemeToggle({ className = "icon-btn" }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.add("theme-easing");
    root.classList.toggle("dark", dark);
    window.setTimeout(() => root.classList.remove("theme-easing"), 320);
    try {
      localStorage.setItem("pace-theme", dark ? "dark" : "light");
    } catch {
      /* storage can be blocked; the toggle still works for this page */
    }
  }

  return (
    <button type="button" className={className} onClick={toggle} aria-label="Toggle light and dark mode">
      <IconMoonFilled className="ti dark:hidden" size={16} aria-hidden />
      <IconSunFilled className="ti hidden dark:block" size={16} aria-hidden />
    </button>
  );
}
