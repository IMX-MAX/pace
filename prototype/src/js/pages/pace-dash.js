/* Contractor dashboard: what's active, what's quoted, what's blocked. */
(function () {
  const P = window.Pace, V = window.PaceViews, I = window.WhirlIcons;
  const $ = (s) => document.querySelector(s);

  function render() {
    const t = P.totals();
    const quoted = P.QUOTES.reduce((a, q) => a + q.amount, 0);
    const kpi = (i, icon, label, value, sub) => `<div class="card kpi rise" style="--i:${i}"><div class="kpi__top">${I[icon]}${label}</div><span class="t-metric">${value}</span><span class="t-caption muted">${sub}</span></div>`;
    $("#kpis").innerHTML = kpi(0, "hammer", "Active jobs", P.JOBS.length, "2 finishing this month")
      + kpi(1, "file-text", "Quotes awaiting approval", P.QUOTES.length, `${P.money(quoted)} out for signature`)
      + kpi(2, "alert-circle", "Decisions holding work", P.WAITING.length, "Oldest waiting 3 days")
      + kpi(3, "circle-check", "Approved extras", P.money(t.extras, true), `${t.approved.length} changes on Alvarez`);
    $("#jobs").innerHTML = P.JOBS.map((j) => `
      <${j.href ? `a href="${j.href}"` : "div"} class="job">
        <span class="project__icon project__icon--mono">${I.home}</span>
        <div style="min-width:0"><div class="job__title truncate">${j.name}</div><div class="job__sub truncate">${j.client}</div></div>
        <div class="hide-sm"><div class="t-caption">${j.stage}</div><div class="job__sub">${j.next}</div></div>
        <div class="hide-sm stack" style="gap:4px"><div class="meter meter--primary"><span style="width:${j.progress}%"></span></div><span class="t-caption muted num">${j.progress}% complete</span></div>
        <div class="hide-sm">${j.flag ? `<span class="badge badge--wait">${j.flag}</span>` : '<span class="badge badge--good">On schedule</span>'}</div>
        <span class="muted">${j.href ? I["arrow-right"] : ""}</span>
      </${j.href ? "a" : "div"}>`).join("");
    const waiting = P.WAITING.map((w) => w.title.includes("outlets") && !t.pending.some((c) => c.title.includes("outlets")) ? null : w).filter(Boolean);
    $("#waiting").innerHTML = waiting.map((w) => `
      <div class="blocker"><span class="blocker__icon">${I.hourglass}</span>
        <div style="flex:1;min-width:0"><div class="t-ui truncate">${w.title}</div><div class="t-caption muted" style="margin-top:3px">${w.client} · blocks ${w.blocks} · ${w.waiting}</div></div>
        <button class="btn btn--outline btn--sm" data-toast="Reminder sent to ${w.client.split(" ")[0]}">Nudge</button></div>`).join("")
      || `<div class="blocker"><span class="t-label muted">Nothing is waiting on clients.</span></div>`;
    $("#quotes").innerHTML = P.QUOTES.map((q) => `
      <div class="blocker"><span class="srow-set__icon">${I["file-text"]}</span>
        <div style="flex:1;min-width:0"><div class="t-ui">${q.name}</div><div class="t-caption muted" style="margin-top:3px">${q.client} · sent ${q.sent}</div></div>
        ${q.viewed ? '<span class="badge badge--outline">Viewed</span>' : '<span class="badge badge--outline">Not opened</span>'}<span class="num" style="font-weight:500;width:72px;text-align:right">${P.money(q.amount)}</span></div>`).join("");
    $("#recent").innerHTML = V.history(P.changes());
  }
  render();
  const off = P.subscribe(render);
  window.PaceDash = { dispose: () => off() };
})();
