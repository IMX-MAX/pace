/* Cross-job schedule. Day 0 = Mon Nov 23; today = Tue Dec 1 (day 8). */
(function () {
  const COLS = 28, TODAY = 8;
  const JOBS = [
    ["Alvarez · Kitchen + basement", [["Drywall + mudding", 0, 11, "active"], ["Cabinets", 15, 3, "blocked", "Waiting on outlet approval"], ["Counters", 18, 2, "todo"], ["Flooring", 20, 3, "blocked", "Grout color"], ["Paint + walkthrough", 23, 4, "todo"]]],
    ["Chen · Primary bathroom", [["Tile", 0, 10, "active"], ["Fixtures", 11, 4, "todo"], ["Glass + punch list", 16, 3, "todo"]]],
    ["Shah · Basement apartment", [["Framing", 0, 9, "done"], ["Egress window", 9, 4, "blocked", "Window size"], ["Inspection", 13, 1, "todo"], ["Insulation + drywall", 14, 10, "todo"]]],
    ["Reilly · Back deck", [["Railings", 0, 6, "done"], ["Punch list", 6, 3, "active"], ["Walkthrough", 10, 1, "todo"]]],
  ];
  const pct = (d) => `${(d / COLS) * 100}%`;
  const days = Array.from({ length: 4 }, (_, w) => `<span style="position:absolute;left:calc(${pct(w * 7)} + 6px)">${["Nov 23", "Nov 30", "Dec 7", "Dec 14"][w]}</span>`).join("");
  const today = `<span class="gantt__today" style="left:${pct(TODAY + 0.5)}"></span>`;
  document.querySelector("#gantt").innerHTML = `<div class="gantt__row gantt__head"><span class="gantt__label">Job · phase</span><div class="gantt__track" style="background:none">${days}</div></div>`
    + JOBS.map(([job, phases]) => `<div class="gantt__row gantt__job"><span class="gantt__label">${job}</span><div class="gantt__track">${today}</div></div>`
      + phases.map(([n, s, l, st, why]) => {
        const text = why || n, inside = (l >= 6 && text.length <= l * 3.2) || s + l > COLS - 3;
        const bar = `<span class="gantt__bar" data-s="${st}" style="left:${pct(s)};width:calc(${pct(l)} - 3px)">${inside ? text : ""}</span>`;
        const tag = inside ? "" : `<span class="gantt__tag" data-s="${st}" style="left:calc(${pct(s + l)} + 4px)">${text}</span>`;
        return `<div class="gantt__row"><span class="gantt__label muted truncate">${n}</span><div class="gantt__track">${today}${bar}${tag}</div></div>`;
      }).join("")).join("");
})();
