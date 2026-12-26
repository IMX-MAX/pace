export type ThemeChoice = "system" | "light" | "dark";
const KEY = "pace-theme";
const EVENT = "pace:theme";

/** What this device is set to. "system" follows the computer or phone. */
export function readTheme(): ThemeChoice {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : "system";
  } catch {
    return "system";
  }
}

export function onThemeChange(notify: () => void) {
  window.addEventListener(EVENT, notify);
  return () => window.removeEventListener(EVENT, notify);
}

/** Applies a theme with the kit's easing and remembers the choice. */
export function setTheme(choice: ThemeChoice) {
  const root = document.documentElement;
  const dark = choice === "dark" || (choice === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.classList.add("theme-easing");
  root.classList.toggle("dark", dark);
  window.setTimeout(() => root.classList.remove("theme-easing"), 320);
  try {
    localStorage.setItem(KEY, choice);
  } catch {
    /* storage can be blocked; the choice still works for this page */
  }
  window.dispatchEvent(new Event(EVENT));
}

export const toggleTheme = () => setTheme(document.documentElement.classList.contains("dark") ? "light" : "dark");
