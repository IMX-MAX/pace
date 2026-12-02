/* Hero: cursor spotlight on the blueprint grid, pointer parallax for the
   phone + floating chips, and a client link you can actually approve. */
(function () {
  const { reduce, clamp, money, countTo, later, listen, frameLoop, I } = window.PaceL;
  const $ = (s) => document.querySelector(s);
  const hero = $(".hero2"), bg = $(".hero2__bg"), stage = $("#stage");

  if (!reduce && matchMedia("(pointer: fine)").matches) {
    let px = 0, py = 0, mx = 0, my = 0;
    const paint = frameLoop(() => {
      bg.style.setProperty("--mx", `${mx}px`); bg.style.setProperty("--my", `${my}px`);
      stage.style.setProperty("--px", px.toFixed(3)); stage.style.setProperty("--py", py.toFixed(3));
    });
    listen(hero, "pointermove", (e) => {
      const r = hero.getBoundingClientRect(), s = stage.getBoundingClientRect();
      mx = e.clientX - r.left; my = e.clientY - r.top;
      px = clamp((e.clientX - (s.left + s.width / 2)) / (s.width / 2), -1, 1);
      py = clamp((e.clientY - (s.top + s.height / 2)) / (s.height / 2), -1, 1);
      paint();
    });
    listen(hero, "pointerleave", () => { px = 0; py = 0; paint(); });
  }

  const btn = $("#ph-approve"), total = $("#ph-total"), toastEl = $("#ph-toast");
  total.dataset.value = "40029";
  function burst(from) {
    if (reduce) return;
    const r = from.getBoundingClientRect(), host = $(".phone__screen"), h = host.getBoundingClientRect();
    for (let i = 0; i < 10; i++) {
      const d = document.createElement("span"), a = (i / 10) * Math.PI * 2, dist = 36 + (i % 3) * 14;
      d.className = "burst";
      d.style.left = `${r.left - h.left + r.width / 2 - 4}px`; d.style.top = `${r.top - h.top + r.height / 2 - 4}px`;
      d.style.setProperty("--bx", `${Math.cos(a) * dist}px`); d.style.setProperty("--by", `${Math.sin(a) * dist}px`);
      d.addEventListener("animationend", () => d.remove(), { once: true });
      host.appendChild(d);
    }
  }
  listen(btn, "click", () => {
    if (btn.disabled) return;
    btn.disabled = true;
    btn.innerHTML = `${I.check}Approved just now`;
    const status = $("#ph-status"); status.className = "badge badge--good"; status.textContent = "Approved";
    $("#ph-co3").hidden = false;
    countTo(total, 40449);
    burst(btn);
    toastEl.classList.add("on");
    later(() => toastEl.classList.remove("on"), 2600);
  });
  window.PaceHero = { money };
})();
