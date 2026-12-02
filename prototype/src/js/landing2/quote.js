/* Interactive quote: locked base scope + add-ons that move the total,
   finish date and payment split. */
(function () {
  const { money, countTo, listen, I } = window.PaceL;
  const $ = (s) => document.querySelector(s);
  const START = new Date(2026, 9, 27);
  const ITEMS = [
    { name: "Demolition + haul-away", note: "Base scope", price: 3030, days: 5, locked: true },
    { name: "Rough-in electrical + plumbing", note: "Base scope", price: 6760, days: 9, locked: true },
    { name: "Shaker cabinets + laminate counters", note: "Base scope", price: 15828, days: 12, locked: true },
    { name: "Pot lights, kitchen + basement", note: "14 lights", price: 2310, days: 1, on: true },
    { name: "Quartz instead of laminate", note: "Calacatta-look, eased edge", price: 2850, days: 3 },
    { name: "Heated tile floor, kitchen", note: "Programmable thermostat", price: 1900, days: 2 },
    { name: "Basement LVP flooring", note: "640 sq ft", price: 4096, days: 2, on: true },
    { name: "Paint + trim package", note: "Walls, ceilings, doors", price: 4600, days: 3, on: true },
  ];
  const MAX_DAYS = ITEMS.reduce((a, i) => a + i.days, 0) + 6;
  const host = $("#addons");
  host.innerHTML = ITEMS.map((it, i) => `<button class="addon" data-i="${i}" aria-pressed="${!!(it.locked || it.on)}"${it.locked ? " disabled" : ""}>
    <span class="addon__box">${I.check}</span><span><b>${it.name}</b><small>${it.note}${it.days ? ` · ${it.days} day${it.days > 1 ? "s" : ""}` : ""}</small></span><span class="num">${it.locked ? money(it.price) : money(it.price, true)}</span></button>`).join("");

  const fmtDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  function update() {
    const chosen = ITEMS.filter((it, i) => it.locked || host.children[i].getAttribute("aria-pressed") === "true");
    const total = chosen.reduce((a, i) => a + i.price, 0), days = chosen.reduce((a, i) => a + i.days, 0) + 6;
    countTo($("#qb-total"), total);
    const end = new Date(START); end.setDate(end.getDate() + Math.round(days * 1.4));
    $("#qb-finish").textContent = `Finish ${fmtDate(end)} · ${days} work days`;
    $("#qb-dayfill").style.width = `${(days / MAX_DAYS) * 100}%`;
    const pay = [["Deposit on approval", 5000], ["Rough-in complete", Math.round(total * 0.4)]];
    pay.push(["Final walkthrough", total - pay[0][1] - pay[1][1]]);
    [...$("#qb-pay").children].forEach((s, i) => (s.style.flexGrow = String(pay[i][1])));
    $("#qb-paylist").innerHTML = pay.map(([n, v]) => `<div class="ledger__row"><span>${n}</span><b>${money(v)}</b></div>`).join("");
  }
  listen(host, "click", (e) => {
    const b = e.target.closest(".addon"); if (!b || b.disabled) return;
    b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
    update();
  });
  update();
})();
