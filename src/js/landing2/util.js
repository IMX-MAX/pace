/* Shared helpers for the v2 landing page. Every module registers its
   teardown in PaceL.disposers; they all run on pagehide. */
(function () {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const money = (n, sign = false) => `${sign && n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  const disposers = [];

  const springs = new WeakMap();
  function countTo(el, to, fmt = money) {
    if (!el) return;
    if (reduce) { el.textContent = fmt(to); return; }
    let s = springs.get(el);
    if (!s) {
      const from = Number(el.dataset.value || 0);
      s = new window.WhirlMotion.Spring(from, { stiffness: 170, damping: 26, mass: 1, onUpdate: (v) => (el.textContent = fmt(v)) });
      springs.set(el, s);
      disposers.push(() => s.stop());
    }
    el.dataset.value = String(to);
    s.to(to);
  }

  function onView(el, fn, { threshold = 0.35, once = true } = {}) {
    if (!el) return () => {};
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      fn(e); if (once) io.disconnect();
    }), { threshold });
    io.observe(el);
    disposers.push(() => io.disconnect());
    return () => io.disconnect();
  }

  const timers = new Set();
  function later(fn, ms) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); return id; }
  function clearLater() { timers.forEach(clearTimeout); timers.clear(); }
  disposers.push(clearLater);

  function listen(target, type, fn, opts) { target.addEventListener(type, fn, opts); disposers.push(() => target.removeEventListener(type, fn, opts)); }
  function frameLoop(fn) { let raf = 0; const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; fn(); }); }; disposers.push(() => cancelAnimationFrame(raf)); return kick; }

  addEventListener("pagehide", () => disposers.splice(0).forEach((d) => d()), { once: true });
  window.PaceL = { reduce, clamp, money, countTo, onView, later, clearLater, listen, frameLoop, disposers, I: window.WhirlIcons };
})();
