/* Shared Pace renderers: the same ledger, timeline and change history
   appear on the contractor side and on the client link. */
(function () {
  const { money, days } = window.Pace;
  const I = window.WhirlIcons;
  const { Spring } = window.WhirlMotion;

  const ledger = (t, { pending = true } = {}) => `
    <div class="ledger">
      <div class="ledger__row"><span>Original quote</span><span class="t-caption muted">approved Oct 16</span><b>${money(t.base)}</b></div>
      ${t.approved.map((c) => `<div class="ledger__row ledger__row--sub"><span class="mono">${c.id}</span><span class="truncate">${c.title}</span><b>${money(c.amount, true)}</b></div>`).join("")}
      <div class="ledger__total"><span class="t-ui">Agreed total</span><span class="t-metric" data-total="${t.agreed}">${money(t.agreed)}</span></div>
      ${pending && t.pending.length ? `<div class="ledger__row ledger__row--sub" style="padding-left:0">${I.hourglass}<span>${t.pending.length} change${t.pending.length > 1 ? "s" : ""} awaiting approval</span><b>${money(t.pendingAmount, true)}</b></div>` : ""}
    </div>`;

  const TL_ICON = { done: "circle-check", active: "circle-dot", next: "circle-dashed", todo: "circle-dashed" };
  const timeline = (phases) => `<div class="tl">${phases.map(([n, d, s]) => `
    <div class="tl__item" data-s="${s}"><span class="tl__dot">${I[TL_ICON[s]]}</span><span class="tl__name">${n}${s === "active" ? ' <span class="badge" style="margin-left:6px">In progress</span>' : s === "next" ? ' <span class="badge badge--outline" style="margin-left:6px">Next</span>' : ""}</span><span class="t-caption muted num">${d}</span></div>`).join("")}</div>`;

  const photos = (list) => `<div class="photos">${list.map(([cap, d, c]) => `
    <div class="photo"><div class="photo__img">${I.photo}</div><div class="photo__cap">${cap}<span>${d}</span></div></div>`).join("")}</div>`;

  const STATUS = { approved: '<span class="badge badge--good">Approved</span>', pending: '<span class="badge badge--wait">Awaiting client</span>', declined: '<span class="badge badge--outline">Declined</span>' };
  const history = (cs) => `<div class="history">${cs.slice().reverse().map((c) => `
    <div class="history__row"><span class="mono t-caption muted">${c.id}</span><div style="min-width:0"><div class="truncate" style="font-weight:500">${c.title}</div><div class="t-caption muted">Sent ${c.sentAt}${c.at ? ` · ${c.status} ${c.at}` : ""}</div></div><span class="num" style="font-weight:500">${money(c.amount, true)}</span>${STATUS[c.status]}</div>`).join("")}</div>`;

  const changeCard = (c, t, { client }) => `
    <div class="card change" data-status="${c.status}">
      <div class="row"><span class="mono t-caption muted">${c.id}</span>${STATUS[c.status]}<span class="spacer"></span><span class="t-caption muted">Sent ${c.sentAt}</span></div>
      <div><div class="t-heading">${c.title}</div><div class="t-label muted" style="margin-top:2px">${c.detail}</div></div>
      <div class="change__facts">
        <div class="stat"><b class="num">${money(c.amount, true)}</b><span>price difference</span></div>
        <div class="stat"><b class="num">${money(t.agreed + (c.status === "pending" ? c.amount : 0))}</b><span>${c.status === "pending" ? "new agreed total" : "agreed total"}</span></div>
        <div class="stat"><b>${days(c.days)}</b><span>${c.days ? "to the finish date" : "finish date holds"}</span></div>
      </div>
      ${c.status === "pending" && client ? `<div class="change__actions"><button class="btn btn--outline" data-decline="${c.id}">Decline</button><button class="squish" data-approve="${c.id}">${I.check}Approve ${money(c.amount, true)}</button></div>` : ""}
      ${c.status === "pending" && !client ? `<div class="change__actions"><button class="btn btn--ghost btn--sm" data-toast="Reminder sent to Maria">${I.send}Nudge client</button></div>` : ""}
    </div>`;

  /* Count the agreed total from its old value to the new one on a spring. */
  function countTo(el, from, to) {
    if (!el || from === to) return;
    const s = new Spring(from, { stiffness: 170, damping: 26, mass: 1, onUpdate: (v) => (el.textContent = money(Math.round(v))) });
    s.set(from); s.to(to);
    el.classList.remove("edit-flash"); void el.offsetWidth; el.classList.add("edit-flash");
  }

  window.PaceViews = { ledger, timeline, photos, history, changeCard, countTo, STATUS };
})();
