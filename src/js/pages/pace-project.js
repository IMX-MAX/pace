/* Contractor project page: quote, schedule, photos, changes + private costs. */
(function () {
  const P = window.Pace, V = window.PaceViews, I = window.WhirlIcons, D = P.PROJECT;
  const $ = (s) => document.querySelector(s);
  const disposers = [];

  $("#p-name").textContent = D.name;
  $("#p-sub").textContent = `${D.client} · ${D.address} · ${D.start} – ${D.finish}`;
  $("#quote").innerHTML = `<div class="panel__head" style="padding-bottom:12px"><h3>Itemized quote</h3><span class="spacer"></span><span class="t-caption muted">Approved by client ${D.quoteApprovedAt}</span></div>
    ${D.sections.map((s) => `<div><div class="qsec__head">${I[s.icon] || ""}<span class="t-ui">${s.name}</span><span class="spacer"></span><span class="num t-ui">${P.money(s.items.reduce((a, [, q, , p]) => a + q * p, 0))}</span></div>
      ${s.items.map(([n, q, u, p]) => `<div class="qline"><span>${n}</span><span class="muted">${q.toLocaleString()} ${u}</span><span class="muted">${P.money(p)}</span><span>${P.money(Math.round(q * p))}</span></div>`).join("")}</div>`).join("")}
    <div class="qline" style="padding:12px 16px"><span class="t-ui">Quote total</span><span></span><span></span><span class="t-ui">${P.money(P.quoteTotal())}</span></div>`;
  $("#schedule").innerHTML = V.timeline(D.phases);
  $("#photos").innerHTML = V.photos(D.photos);
  const spent = D.private.costs.reduce((a, [, v]) => a + v, 0);
  $("#receipts").innerHTML = D.private.receipts.map(([n, d, v]) => `<div class="srow">${I.receipt}<span class="srow__label">${n}</span><span class="srow__meta">${d} · $${v.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span></div>`).join("");
  $("#notes").textContent = D.private.notes;

  function render() {
    const t = P.totals(), cs = P.changes();
    $("#ledger").innerHTML = V.ledger(t);
    $("#changes").innerHTML = cs.filter((c) => c.status === "pending").map((c) => V.changeCard(c, t, { client: false })).join("")
      || `<div class="card card__pad t-label muted">No changes waiting on Maria.</div>`;
    $("#history").innerHTML = V.history(cs);
    const margin = t.agreed - spent;
    $("#costs").innerHTML = D.private.costs.map(([n, v]) => `<div class="ledger__row"><span>${n}</span><b>${P.money(v)}</b></div>`).join("")
      + `<div class="ledger__total"><span class="t-ui">Spent to date</span><span class="t-heading num" style="margin-left:auto">${P.money(spent)}</span></div>
         <div class="ledger__row"><span class="muted">Projected margin</span><b class="delta delta--up">${P.money(margin)} · ${Math.round((margin / t.agreed) * 100)}%</b></div>`;
  }
  render();
  disposers.push(P.subscribe(render));

  const tabs = $("#tabs");
  const show = (tab) => document.querySelectorAll(".tabs-panel").forEach((p) => (p.hidden = p.dataset.tab !== tab));
  const onTab = (e) => show(e.detail);
  tabs.addEventListener("change", onTab);
  disposers.push(() => tabs.removeEventListener("change", onTab));
  const initial = new URLSearchParams(location.search).get("tab");
  if (initial) { tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.value === initial))); show(initial); }

  const onSend = (e) => {
    if (!e.target.closest("#co-send")) return;
    const amount = Number($("#co-amount").value), title = $("#co-title").value.trim();
    if (!title || Number.isNaN(amount)) return window.WhirlKit.toast("Add a title and a price difference", "alert-circle");
    const id = P.addChange({ title, detail: $("#co-detail").value.trim(), amount, days: Number($("#co-days").value) || 0 });
    window.WhirlKit.toast(`${id} sent to Maria`, "send");
  };
  document.addEventListener("click", onSend);
  disposers.push(() => document.removeEventListener("click", onSend));
  window.PaceProject = { dispose: () => disposers.splice(0).forEach((d) => d()) };
})();
