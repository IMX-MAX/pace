/* Magnetic buttons and a seamless marquee. */
(function () {
  const { reduce, listen } = window.PaceL;
  const track = document.querySelector("#marquee");
  track.innerHTML += track.innerHTML;

  if (!reduce && matchMedia("(pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      el.style.transition = "translate 380ms var(--ease-out), scale var(--dur-hover) var(--ease-out)";
      listen(el, "pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.translate = `${((e.clientX - r.left) / r.width - 0.5) * 10}px ${((e.clientY - r.top) / r.height - 0.5) * 8}px`;
      });
      listen(el, "pointerleave", () => (el.style.translate = "0 0"));
    });
  }
})();
