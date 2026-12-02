/* Change demo: Sam's change types itself in, you send it, then you approve
   it as Maria. Both sides update; replay resets the whole thing. */
(function () {
  const { money, countTo, onView, later, clearLater, listen, reduce, I } = window.PaceL;
  const $ = (s) => document.querySelector(s);
  const typed = [...document.querySelectorAll("#co-demo .typed")];
  const send = $("#co-send"), approve = $("#co-approve"), decline = $("#co-decline"), wire = $("#co-wire"), body = $("#co-body"), status = $("#co-status"), note = $("#co-left-note"), hist = $("#co-hist");
  const clock = () => new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const BASE = [["CO-2", "Keep existing pantry door", "Sent Nov 20 · approved Nov 20", -180], ["CO-1", "Upgrade counters to quartz", "Sent Nov 14 · approved Nov 15", 2850]];
  let rows = [];

  const row = ([id, title, when, amt, st = "approved"]) => `<div class="history__row"><span class="mono t-caption muted">${id}</span><div style="min-width:0"><div class="truncate" style="font-weight:500">${title}</div><div class="t-caption muted">${when}</div></div><span class="num" style="font-weight:500">${money(amt, true)}</span>${
    st === "approved" ? '<span class="badge badge--good">Approved</span>' : st === "pending" ? '<span class="badge badge--wait">Awaiting client</span>' : '<span class="badge badge--outline">Declined</span>'}</div>`;
  const paintHist = () => (hist.innerHTML = rows.map(row).join(""));

  function type(i = 0) {
    if (i >= typed.length) { typed.forEach((t) => t.style.setProperty("--caret", "0")); send.disabled = false; return; }
    const el = typed[i], text = el.dataset.type;
    el.style.setProperty("--caret", "1");
    if (reduce) { el.textContent = text; return type(i + 1); }
    let n = 0;
    const step = () => { el.textContent = text.slice(0, ++n); if (n < text.length) later(step, 34); else { el.style.setProperty("--caret", "0"); later(() => type(i + 1), 220); } };
    step();
  }
  function reset() {
    clearLater();
    typed.forEach((t) => (t.textContent = ""));
    [send, approve, decline].forEach((b) => (b.disabled = true));
    send.innerHTML = `${I.send}Send to Maria`;
    approve.innerHTML = `${I.check}Approve +$420`;
    wire.classList.remove("go"); body.style.opacity = ".35";
    status.className = "badge badge--outline"; status.textContent = "Waiting";
    note.dataset.value = "40029"; note.textContent = "Agreed total $40,029";
    rows = [...BASE]; paintHist();
  }
  listen(send, "click", () => {
    send.disabled = true; send.innerHTML = `${I.check}Sent`;
    wire.classList.remove("go"); void wire.offsetWidth; wire.classList.add("go");
    rows = [["CO-3", "Two extra outlets on the island", `Sent ${clock()}`, 420, "pending"], ...BASE]; paintHist();
    later(() => { body.style.opacity = "1"; status.className = "badge badge--wait"; status.textContent = "Needs approval"; approve.disabled = decline.disabled = false; }, reduce ? 0 : 850);
  });
  listen(approve, "click", () => {
    approve.disabled = decline.disabled = true; approve.innerHTML = `${I.check}Approved`;
    status.className = "badge badge--good"; status.textContent = "Approved";
    countTo(note, 40449, (v) => `Agreed total ${money(v)} · approved ${clock()}`);
    countTo($("#co-total"), 40449);
    rows = [["CO-3", "Two extra outlets on the island", `Sent ${clock()} · approved ${clock()}`, 420], ...BASE]; paintHist();
    window.WhirlKit.toast("Approved. The agreed total is now $40,449", "circle-check");
  });
  listen(decline, "click", () => {
    approve.disabled = decline.disabled = true;
    status.className = "badge badge--outline"; status.textContent = "Declined";
    note.textContent = "Declined. Total unchanged at $40,029";
    rows = [["CO-3", "Two extra outlets on the island", `Sent ${clock()} · declined ${clock()}`, 420, "declined"], ...BASE]; paintHist();
  });
  listen($("#co-replay"), "click", () => { reset(); type(); });
  reset();
  onView($("#co-demo"), () => type(), { threshold: 0.5 });
})();
