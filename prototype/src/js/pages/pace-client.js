/* Client link: what's included, what's done, what's next, what to decide. */
(function () {
  const P = window.Pace, V = window.PaceViews, I = window.WhirlIcons, D = P.PROJECT;
  const $ = (s) => document.querySelector(s);
  const disposers = [];
  let grout = null;

  $("#included").innerHTML = D.sections.map((s, i) => `<details class="qsec"${i === 0 ? " open" : ""}><summary class="qsec__head">${I[s.icon] || ""}<span class="t-ui">${s.name}</span><span class="spacer"></span><span class="num t-ui">${P.money(s.items.reduce((a, [, q, , p]) => a + q * p, 0))}</span><span class="chev muted">${I["arrow-right"].replace("<svg", '<svg style="rotate:90deg"')}</span></summary>
    ${s.items.map(([n, q, u]) => `<div class="qline" style="grid-template-columns:1fr auto"><span>${n}</span><span class="muted">${q.toLocaleString()} ${u}</span></div>`).join("")}</details>`).join("");
  $("#photos").innerHTML = V.photos(D.photos.slice(-3)).replace('class="photos"', 'class="photos" style="grid-template-columns:repeat(3,1fr)"');
  $("#timeline").innerHTML = V.timeline(D.phases);

  function render(prev) {
    const t = P.totals(), cs = P.changes();
    const groutCard = `<div class="card change"><div class="row"><span class="mono t-caption muted">D-2</span><span class="badge badge--outline">Due Dec 9</span><span class="spacer"></span><span class="t-caption muted">Blocks flooring</span></div>
      <div><div class="t-heading">Pick a grout color for the kitchen tile</div><div class="t-label muted" style="margin-top:2px">Included in your price — no cost difference.</div></div>
      <div class="choice">${[["Bright white", "#f4f4f2"], ["Warm grey", "#a8a39b"], ["Charcoal", "#3b3b3d"]].map(([n, c]) => `<button data-grout="${n}" aria-pressed="${grout === n}"><i style="background:${c}"></i>${n}</button>`).join("")}</div></div>`;
    const pending = cs.filter((c) => c.status === "pending");
    $("#decisions").innerHTML = pending.map((c) => V.changeCard(c, t, { client: true })).join("") + (grout ? "" : groutCard);
    $("#decide-count").textContent = `${pending.length + (grout ? 0 : 1)} item${pending.length + (grout ? 0 : 1) === 1 ? "" : "s"}`;
    $("#ledger").innerHTML = V.ledger(t);
    $("#history").innerHTML = V.history(cs);
    $("#finish").textContent = `Finish: ${D.finish}${t.days ? ` (+${t.days} days from approved changes)` : ""}`;
    if (prev !== undefined) V.countTo($("[data-total]"), prev, t.agreed);
  }
  render();
  disposers.push(P.subscribe(() => render()));

  const onClick = (e) => {
    const a = e.target.closest("[data-approve]"), d = e.target.closest("[data-decline]"), g = e.target.closest("[data-grout]");
    if (a) { const prev = P.totals().agreed; P.setStatus(a.dataset.approve, "approved"); render(prev); window.WhirlKit.toast("Approved — Sam has been notified", "circle-check"); }
    if (d) { P.setStatus(d.dataset.decline, "declined"); window.WhirlKit.toast("Declined — Sam has been notified", "x"); }
    if (g) { grout = g.dataset.grout; render(); window.WhirlKit.toast(`${grout} grout chosen`, "check"); }
  };
  document.addEventListener("click", onClick);
  disposers.push(() => document.removeEventListener("click", onClick));
  window.PaceClient = { dispose: () => disposers.splice(0).forEach((d) => d()) };
})();
