/* Shell behaviors: sidebar collapse, scroll-edge frost, section tracking.
   Each owner returns a disposer so a long-lived host could tear it down. */
(function () {
  const root = document.documentElement;
  const disposers = [];

  const onToggle = (e) => {
    if (!e.target.closest("[data-sidebar-toggle]")) return;
    const collapsed = root.toggleAttribute("data-sidebar-collapsed");
    localStorage.setItem("whirl-kit-sidebar", collapsed ? "1" : "0");
  };
  if (localStorage.getItem("whirl-kit-sidebar") === "1") root.setAttribute("data-sidebar-collapsed", "");
  document.addEventListener("click", onToggle);
  disposers.push(() => document.removeEventListener("click", onToggle));

  document.querySelectorAll(".main").forEach((main) => {
    const scroller = main.querySelector(".main__scroll");
    if (!scroller) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; main.toggleAttribute("data-scrolled", scroller.scrollTop > 4); });
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    disposers.push(() => { cancelAnimationFrame(frame); scroller.removeEventListener("scroll", onScroll); });

    const links = [...document.querySelectorAll('.sidebar a.srow[href^="#"]')];
    if (!links.length) return;
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        links.forEach((l) => l.setAttribute("aria-current", String(l.getAttribute("href") === `#${en.target.id}`)));
      }
    }, { root: scroller, rootMargin: "-20% 0px -70% 0px" });
    links.forEach((l) => { const s = document.querySelector(l.getAttribute("href")); if (s) io.observe(s); });
    disposers.push(() => io.disconnect());
  });

  window.WhirlShell = { dispose: () => disposers.splice(0).forEach((d) => d()) };
})();
