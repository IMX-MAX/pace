/* Monthly / annual toggle: prices and billing notes swap with a short blur. */
(function () {
  const seg = document.querySelector("#billing");
  if (!seg) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const timers = new Set();
  const onChange = (e) => {
    const key = e.detail === "monthly" ? "m" : "a";
    document.querySelectorAll(".price-swap, .tier__bill[data-m]").forEach((el) => {
      el.classList.add("out");
      const id = setTimeout(() => { timers.delete(id); el.textContent = el.dataset[key]; el.classList.remove("out"); }, reduce ? 0 : 160);
      timers.add(id);
    });
  };
  seg.addEventListener("change", onChange);
  window.PacePricing = { dispose: () => { seg.removeEventListener("change", onChange); timers.forEach(clearTimeout); timers.clear(); } };
})();
