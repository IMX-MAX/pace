/** Flips light/dark with the kit's easing and remembers the choice. */
export function toggleTheme() {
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
