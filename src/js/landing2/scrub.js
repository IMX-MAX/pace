/* Scroll runs the job: phases tick off and photos land as you scroll. */
(function () {
  const { clamp, listen, frameLoop, I } = window.PaceL;
  const $ = (s) => document.querySelector(s);
  const PHASES = [["Demolition", "Oct 27"], ["Rough-in electrical + plumbing", "Nov 3"], ["City inspection", "Nov 12"], ["Drywall + mudding", "Nov 17"], ["Cabinets", "Dec 8"],
    ["Counters + backsplash", "Dec 11"], ["Flooring", "Dec 13"], ["Paint + trim", "Dec 16"], ["Final walkthrough", "Dec 19"]];
  const SHOTS = [[1, "hammer", "Uppers out", "Oct 28"], [3, "bolt", "Inspection passed", "Nov 12"], [5, "ruler", "Cabinets in", "Dec 9"], [7, "paint", "Paint, kitchen", "Dec 16"]];
  const section = $("#build"), tl = $("#scrub-tl"), now = $("#scrub-now");
  $("#shots").innerHTML = SHOTS.map(([, icon, cap, d], n) => `<div class="shot" style="--n:${n}"><div class="photo__img">${I[icon]}</div><div class="photo__cap">${cap}<span>${d}</span></div></div>`).join("");
  const shots = [...document.querySelectorAll(".shot")];
  const ICON = { done: "circle-check", active: "circle-dot", next: "circle-dashed", todo: "circle-dashed" };
  const mobile = matchMedia("(max-width: 960px)");
  let last = -1;

  const update = frameLoop(() => {
    const r = section.getBoundingClientRect(), vh = innerHeight;
    const p = mobile.matches ? clamp((vh * 0.75 - r.top) / Math.max(1, r.height)) * 1.15 : clamp(-r.top / Math.max(1, r.height - vh));
    const k = clamp(p);
    const idx = k >= 0.995 ? PHASES.length : Math.min(PHASES.length - 1, Math.floor(k * PHASES.length));
    $("#scrub-pct").textContent = `${Math.round(k * 100)}%`;
    $("#scrub-bar").style.setProperty("--s", k.toFixed(4));
    if (idx === last) return;
    last = idx;
    tl.innerHTML = PHASES.map(([n, d], i) => {
      const s = i < idx ? "done" : i === idx ? "active" : i === idx + 1 ? "next" : "todo";
      const tag = s === "active" ? ' <span class="badge" style="margin-left:6px">In progress</span>' : s === "next" ? ' <span class="badge badge--outline" style="margin-left:6px">Next</span>' : "";
      return `<div class="tl__item" data-s="${s}"><span class="tl__dot">${I[ICON[s]]}</span><span class="tl__name">${n}${tag}</span><span class="t-caption muted num">${d}</span></div>`;
    }).join("");
    now.textContent = idx >= PHASES.length ? "Complete" : PHASES[idx][0];
    now.className = idx >= PHASES.length ? "badge badge--good" : "badge";
    shots.forEach((s, i) => s.classList.toggle("on", idx >= SHOTS[i][0]));
  });
  listen(window, "scroll", update, { passive: true });
  listen(window, "resize", update);
  update();
})();
