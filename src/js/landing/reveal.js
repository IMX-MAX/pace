/* Scroll moments: nav progress, hero parallax, word + card reveals, counting
   stats, and the footer lifting away to reveal the mark. */
(function () {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const disposers = [];
  const clamp = (v) => Math.min(1, Math.max(0, v));

  $$(".lsec__head h2, .lfoot__cta h2").forEach((h) => {
    h.classList.add("words");
    h.innerHTML = h.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--i:${i}">${w}</span>`).join(" ");
  });

  const counted = new WeakSet();
  function count(el) {
    if (counted.has(el)) return; counted.add(el);
    const to = Number(el.dataset.count), pre = el.dataset.prefix || "", suf = el.dataset.suffix || "";
    if (reduce) return;
    const s = new window.WhirlMotion.Spring(0, { stiffness: 90, damping: 20, mass: 1, onUpdate: (v) => (el.textContent = `${pre}${Math.round(v)}${suf}`) });
    s.to(to);
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(count);
      io.unobserve(e.target);
    }
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  $$("[data-reveal], .words").forEach((el) => io.observe(el));
  disposers.push(() => io.disconnect());

  const nav = $(".lnav"), bar = $(".lnav__progress"), hero = $(".hero__inner"), foot = $(".lfoot"), reveal = $(".logo-reveal");
  let raf = 0;
  function update() {
    raf = 0;
    const y = scrollY, vh = innerHeight, max = document.documentElement.scrollHeight - vh;
    nav.toggleAttribute("data-scrolled", y > 24);
    bar?.style.setProperty("--p", String(clamp(y / Math.max(1, max))));
    if (!reduce) hero.style.setProperty("--h", String(clamp(y / (vh * 0.8))));
    const gap = vh - foot.getBoundingClientRect().bottom;
    reveal.classList.toggle("on", gap > -4);
    reveal.style.setProperty("--r", String(clamp(gap / reveal.offsetHeight)));
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener("scroll", onScroll, { passive: true });
  addEventListener("resize", onScroll);
  update();
  disposers.push(() => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); });

  window.PaceReveal = { dispose: () => disposers.splice(0).forEach((d) => d()) };
})();
