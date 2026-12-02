/* Quote vs final bill: drag (or use arrow keys) to compare the two layers. */
(function () {
  const { clamp, money, onView, listen, reduce } = window.PaceL;
  const $ = (s) => document.querySelector(s);
  const SECTIONS = [["Demolition", 3030], ["Electrical", 4570], ["Plumbing", 2190], ["Cabinets & counters", 15828], ["Flooring", 7141], ["Paint & finish", 4600]];
  const CHANGES = [["CO-1", "Upgrade counters to quartz", "Nov 15", 2850], ["CO-2", "Keep existing pantry door", "Nov 20", -180], ["CO-3", "Two extra outlets on the island", "Dec 2", 420]];
  const base = SECTIONS.reduce((a, [, v]) => a + v, 0), final = base + CHANGES.reduce((a, c) => a + c[3], 0);
  const r = (a, b, c, cls = "") => `<div class="cmp__row ${cls}"><span class="truncate">${a}</span><span>${b}</span><span>${c}</span></div>`;

  $("#cmp-quote").innerHTML = `<div class="cmp__title"><span class="t-heading">Original quote</span><span class="t-caption muted">approved Oct 16</span></div>`
    + SECTIONS.map(([n, v], i) => r(n, `<span class="source">Quote §${i + 1}</span>`, money(v))).join("")
    + CHANGES.map(([, n]) => r(n, '<span class="t-caption muted">Not in quote</span>', "—", "cmp__row--x")).join("")
    + `<div class="cmp__sum"><span class="t-ui">Quote total</span><span class="t-metric">${money(base)}</span></div>`;
  $("#cmp-bill").innerHTML = `<div class="cmp__title" style="justify-content:flex-end"><span class="t-caption muted">INV-1187 · Dec 19</span><span class="t-heading">Final bill</span></div>`
    + SECTIONS.map(([n, v], i) => r(n, `<span class="source">Quote §${i + 1}</span>`, money(v))).join("")
    + CHANGES.map(([id, n, d, v]) => r(n, `<span class="source">${id} · ${d}</span>`, money(v, true))).join("")
    + `<div class="cmp__sum"><span class="badge badge--good">${window.WhirlIcons.check}Matches agreed total</span><span class="t-metric">${money(final)}</span></div>`;

  const cmp = $("#cmp"), handle = $("#cmp-handle");
  let x = 50, anim = 0;
  const set = (v) => { x = clamp(v, 0, 100); cmp.style.setProperty("--x", `${x}%`); handle.setAttribute("aria-valuenow", String(Math.round(x))); };
  const fromEvent = (e) => { const b = cmp.getBoundingClientRect(); set(((e.clientX - b.left) / b.width) * 100); };
  let dragging = false;
  listen(cmp, "pointerdown", (e) => { cancelAnimationFrame(anim); dragging = true; cmp.classList.add("dragging"); cmp.setPointerCapture(e.pointerId); fromEvent(e); });
  listen(cmp, "pointermove", (e) => dragging && fromEvent(e));
  const end = () => { dragging = false; cmp.classList.remove("dragging"); };
  listen(cmp, "pointerup", end); listen(cmp, "pointercancel", end);
  listen(handle, "keydown", (e) => {
    const step = e.shiftKey ? 20 : 5, map = { ArrowLeft: x - step, ArrowRight: x + step, Home: 0, End: 100 };
    if (e.key in map) { e.preventDefault(); set(map[e.key]); }
  });
  set(78);
  /* First time it's on screen, sweep the handle so people see it moves. */
  onView(cmp, () => {
    if (reduce) return set(50);
    const s = new window.WhirlMotion.Spring(78, { stiffness: 120, damping: 14, mass: 1, onUpdate: set });
    s.set(78); s.to(42);
    window.PaceL.disposers.push(() => s.stop());
  }, { threshold: 0.6 });
})();
