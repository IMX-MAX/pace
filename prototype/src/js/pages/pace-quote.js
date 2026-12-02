/* Quote builder: editable line items with live section and quote totals. */
(function () {
  const P = window.Pace, I = window.WhirlIcons;
  const $ = (s) => document.querySelector(s);
  const TAX = 0.13;
  const sections = [
    { name: "Demolition", icon: "hammer", items: [["Remove existing laundry cabinets", 1, 650], ["Strip vinyl floor + underlay", 120, 2.1]] },
    { name: "Plumbing", icon: "droplet", items: [["Move washer box + new drain", 1, 1450], ["Utility sink, supply + install", 1, 980]] },
    { name: "Carpentry", icon: "ruler", items: [["Mudroom bench + cubbies, built-in", 1, 4200], ["Upper cabinets over washer/dryer", 8, 520]] },
    { name: "Finishes", icon: "paint", items: [["Porcelain tile, herringbone", 120, 18], ["Paint walls, ceiling, trim", 1, 1650]] },
  ];
  const line = (si, ii, [n, q, p]) => `<div class="qedit" data-s="${si}" data-i="${ii}">
      <input class="input" data-k="0" value="${n}"><input class="input num-in" data-k="1" type="number" value="${q}"><input class="input num-in" data-k="2" type="number" step="0.01" value="${p}">
      <span class="qedit__total">${P.money(Math.round(q * p))}</span><span></span><button class="icon-btn" data-del aria-label="Remove line">${I.trash}</button></div>`;
  const sum = (s) => s.items.reduce((a, [, q, p]) => a + q * p, 0);

  function renderSections() {
    $("#sections").innerHTML = sections.map((s, si) => `<div class="card card--stack">
      <div class="qsec__head">${I[s.icon]}<span class="t-ui">${s.name}</span><span class="spacer"></span><span class="num t-ui" data-sum="${si}">${P.money(Math.round(sum(s)))}</span></div>
      <div class="qedit qedit--head"><span>Item</span><span>Qty</span><span>Unit price</span><span>Total</span><span></span><span></span></div>
      ${s.items.map((it, ii) => line(si, ii, it)).join("")}
      <div style="padding:6px 10px 10px"><button class="btn btn--ghost btn--sm" data-add="${si}">${I.plus}Add line</button></div></div>`).join("")
      + `<button class="btn btn--outline" style="align-self:flex-start" data-toast="Section added">${I.plus}Add section</button>`;
    renderSummary();
  }
  function renderSummary() {
    const sub = Math.round(sections.reduce((a, s) => a + sum(s), 0)), tax = Math.round(sub * TAX), total = sub + tax;
    $("#summary").innerHTML = sections.map((s) => `<div class="ledger__row"><span>${s.name}</span><b>${P.money(Math.round(sum(s)))}</b></div>`).join("")
      + `<div class="ledger__row muted"><span>HST 13%</span><b>${P.money(tax)}</b></div>
         <div class="ledger__total"><span class="t-ui">Quote total</span><span class="t-metric">${P.money(total)}</span></div>`;
    $("#payments").innerHTML = [["Deposit on approval", 0.25], ["Rough-in complete", 0.35], ["Final walkthrough", 0.4]]
      .map(([n, f]) => `<div class="ledger__row"><span>${n}</span><span class="t-caption muted">${f * 100}%</span><b>${P.money(Math.round(total * f))}</b></div>`).join("");
  }
  renderSections();

  const onInput = (e) => {
    const row = e.target.closest(".qedit[data-s]"); if (!row) return;
    const it = sections[row.dataset.s].items[row.dataset.i], k = Number(e.target.dataset.k);
    it[k] = k === 0 ? e.target.value : Math.max(0, Number(e.target.value) || 0);
    row.querySelector(".qedit__total").textContent = P.money(Math.round(it[1] * it[2]));
    $(`[data-sum="${row.dataset.s}"]`).textContent = P.money(Math.round(sum(sections[row.dataset.s])));
    renderSummary();
  };
  const onClick = (e) => {
    const del = e.target.closest("[data-del]"), add = e.target.closest("[data-add]");
    if (del) { const r = del.closest(".qedit"); sections[r.dataset.s].items.splice(r.dataset.i, 1); renderSections(); }
    if (add) { sections[add.dataset.add].items.push(["New line item", 1, 0]); renderSections(); }
  };
  const root = $("#sections");
  root.addEventListener("input", onInput); root.addEventListener("click", onClick);
  window.PaceQuote = { dispose: () => { root.removeEventListener("input", onInput); root.removeEventListener("click", onClick); } };
})();
