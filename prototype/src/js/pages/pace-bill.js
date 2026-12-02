/* Final bill: quote sections + approved changes, reconciled to the agreed total. */
(function () {
  const P = window.Pace, D = P.PROJECT, I = window.WhirlIcons;
  const $ = (s) => document.querySelector(s);
  const PAID = [["Deposit", "Oct 16", 9340], ["Rough-in milestone", "Nov 13", 12000]];

  function render() {
    const t = P.totals(), tax = Math.round(t.agreed * 0.13), paid = PAID.reduce((a, [, , v]) => a + v, 0);
    const bl = (name, src, amt, cls = "") => `<div class="bline ${cls}"><span>${name}</span><span>${src}</span><span>${amt}</span></div>`;
    $("#lines").innerHTML = `<div class="bline t-caption muted" style="font-weight:500"><span>Line</span><span>Source</span><span>Amount</span></div>`
      + D.sections.map((s, i) => bl(s.name, `<span class="source">Quote §${i + 1}</span>`, P.money(Math.round(s.items.reduce((a, [, q, , p]) => a + q * p, 0))))).join("")
      + t.approved.map((c) => bl(c.title, `<span class="source">${c.id} · ${c.at.split(",")[0]}</span>`, P.money(c.amount, true))).join("")
      + bl("Subtotal", "", P.money(t.agreed), "bline--sum") + bl("HST 13%", "", P.money(tax))
      + PAID.map(([n, d, v]) => bl(`${n} received`, `<span class="t-caption muted">${d}</span>`, P.money(-v))).join("")
      + `<div class="bline bline--sum"><span class="t-ui">Balance due</span><span></span><span class="t-metric">${P.money(t.agreed + tax - paid)}</span></div>`;
    const ok = Math.round(D.sections.reduce((a, s) => a + s.items.reduce((b, [, q, , p]) => b + q * p, 0), 0)) + t.extras === t.agreed;
    $("#recon").innerHTML = `<div class="ledger__row"><span>Original quote</span><b>${P.money(t.base)}</b></div>
      <div class="ledger__row"><span>Approved changes (${t.approved.length})</span><b>${P.money(t.extras, true)}</b></div>
      <div class="ledger__row"><span>Agreed total</span><b>${P.money(t.agreed)}</b></div>
      <div class="ledger__total"><span class="badge ${ok ? "badge--good" : "badge--danger"}">${ok ? I.check + "Matches agreed total" : "Doesn't match the agreed total"}</span></div>
      ${t.pending.length ? `<div class="notice notice--wait">${I["alert-circle"]}<span>${t.pending.length} change still awaiting approval isn't on this bill.</span></div>` : ""}`;
    const events = [["Quote approved", D.quoteApprovedAt, P.money(t.base)], ...P.changes().filter((c) => c.at).map((c) => [`${c.id} ${c.status}`, c.at, c.status === "approved" ? P.money(c.amount, true) : "—"])];
    $("#trail").innerHTML = `<div class="tl">${events.map(([n, d, v]) => `<div class="tl__item" data-s="done"><span class="tl__dot">${I["circle-check"]}</span><span class="tl__name">${n}<div class="t-caption muted">${d}</div></span><span class="num t-caption">${v}</span></div>`).join("")}</div>`;
  }
  render();
  const off = P.subscribe(render);
  window.PaceBill = { dispose: () => off() };
})();
