/* Tiny SVG charts in Whirl's chart language: hairline grid, tabular axis
   labels, series colors assigned strictly in order, a frosted hover card
   with every value (the "relief rule": a legend + hover values always). */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const series = (i) => `var(--series-${i + 1})`;
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent?.appendChild(n); return n;
  };
  const fmt = (n) => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1)}k` : `${Math.round(n)}`;
  const niceMax = (v) => { const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p / 2) * 2 * p; };
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  function tipFor(host) {
    let t = host.querySelector(".chart-tip");
    if (!t) { t = document.createElement("div"); t.className = "chart-tip"; host.appendChild(t); }
    return t;
  }
  function placeTip(host, tip, x, y) {
    const w = host.clientWidth, tw = tip.offsetWidth;
    tip.style.left = `${x + 14 + tw > w ? x - tw - 14 : x + 14}px`;
    tip.style.top = `${Math.max(0, y - 20)}px`;
  }
  function tipHTML(title, rows, fmtv) {
    return `<div class="t-caption" style="margin-bottom:4px">${title}</div>` +
      rows.map((r) => `<div class="chart-tip__row"><i style="background:${r.color}"></i>${r.name}<b>${fmtv(r.value)}</b></div>`).join("");
  }

  /* Line / area — multiple series, monotone-ish smoothing */
  function line(host, { labels, data, names, height = 220, area = true, format = fmt }) {
    host.innerHTML = "";
    host.classList.add("chart");
    const W = host.clientWidth || 600, H = height, pad = { l: 36, r: 8, t: 8, b: 22 };
    const max = niceMax(Math.max(...data.flat()));
    const sx = (i) => pad.l + (i / (labels.length - 1)) * (W - pad.l - pad.r);
    const sy = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, height: H, role: "img" }, host);
    const g = el("g", { class: "grid" }, svg), ax = el("g", { class: "axis" }, svg);
    for (let k = 0; k <= 4; k++) {
      const v = (max / 4) * k, y = sy(v);
      el("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, "stroke-dasharray": k ? "2 3" : "" }, g);
      el("text", { x: pad.l - 8, y: y + 4, "text-anchor": "end" }, ax).textContent = fmt(v);
    }
    const every = Math.ceil(labels.length / 7);
    labels.forEach((l, i) => { if (i % every === 0 || i === labels.length - 1) el("text", { x: sx(i), y: H - 4, "text-anchor": "middle" }, ax).textContent = l; });
    const path = (vals) => vals.map((v, i) => {
      if (!i) return `M${sx(i)},${sy(v)}`;
      const x0 = sx(i - 1), y0 = sy(vals[i - 1]), x1 = sx(i), y1 = sy(v), cx = (x0 + x1) / 2;
      return `C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
    }).join("");
    const defs = el("defs", {}, svg);
    data.forEach((vals, s) => {
      if (area) {
        const id = `g${Math.random().toString(36).slice(2)}`;
        const lg = el("linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
        el("stop", { offset: "0%", "stop-color": series(s), "stop-opacity": s ? 0.08 : 0.16 }, lg);
        el("stop", { offset: "100%", "stop-color": series(s), "stop-opacity": 0 }, lg);
        el("path", { d: `${path(vals)}L${sx(vals.length - 1)},${sy(0)}L${sx(0)},${sy(0)}Z`, fill: `url(#${id})`, class: "chart-area" }, svg);
      }
      const p = el("path", { d: path(vals), fill: "none", stroke: series(s), "stroke-width": 1.75, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
      if (!reduced() && !host.dataset.drawn) {
        const len = p.getTotalLength();
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = `stroke-dashoffset 900ms cubic-bezier(0.22,0.61,0.36,1) ${s * 80}ms`;
        p.style.strokeDashoffset = 0;
      }
    });
    host.dataset.drawn = "1";
    const cross = el("line", { y1: pad.t, y2: H - pad.b, stroke: "var(--foreground)", "stroke-opacity": 0.18, opacity: 0 }, svg);
    const dots = data.map((_, s) => el("circle", { r: 3.5, fill: "var(--surface)", stroke: series(s), "stroke-width": 2, opacity: 0 }, svg));
    const tip = tipFor(host);
    svg.addEventListener("pointermove", (e) => {
      const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(labels.length - 1, Math.round(((x - pad.l) / (W - pad.l - pad.r)) * (labels.length - 1))));
      cross.setAttribute("x1", sx(i)); cross.setAttribute("x2", sx(i)); cross.setAttribute("opacity", 1);
      dots.forEach((d, s) => { d.setAttribute("cx", sx(i)); d.setAttribute("cy", sy(data[s][i])); d.setAttribute("opacity", 1); });
      tip.innerHTML = tipHTML(labels[i], data.map((v, s) => ({ name: names[s], value: v[i], color: series(s) })), format);
      placeTip(host, tip, (sx(i) / W) * r.width, (sy(Math.max(...data.map((d) => d[i]))) / H) * r.height);
      tip.setAttribute("data-open", "");
    });
    svg.addEventListener("pointerleave", () => { tip.removeAttribute("data-open"); cross.setAttribute("opacity", 0); dots.forEach((d) => d.setAttribute("opacity", 0)); });
  }

  /* Stacked bars */
  function bars(host, { labels, data, names, height = 200, format = fmt }) {
    host.innerHTML = ""; host.classList.add("chart");
    const W = host.clientWidth || 600, H = height, pad = { l: 36, r: 4, t: 8, b: 22 };
    const totals = labels.map((_, i) => data.reduce((a, s) => a + s[i], 0));
    const max = niceMax(Math.max(...totals));
    const bw = (W - pad.l - pad.r) / labels.length, gap = Math.max(3, bw * 0.28);
    const sy = (v) => (v / max) * (H - pad.t - pad.b);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, height: H }, host);
    const g = el("g", { class: "grid" }, svg), ax = el("g", { class: "axis" }, svg);
    for (let k = 0; k <= 4; k++) {
      const v = (max / 4) * k, y = H - pad.b - sy(v);
      el("line", { x1: pad.l, x2: W - pad.r, y1: y, y2: y, "stroke-dasharray": k ? "2 3" : "" }, g);
      el("text", { x: pad.l - 8, y: y + 4, "text-anchor": "end" }, ax).textContent = fmt(v);
    }
    const cols = labels.map((l, i) => {
      const x = pad.l + i * bw + gap / 2, w = bw - gap;
      const col = el("g", { class: "bar-col", style: `transform-origin: ${x + w / 2}px ${H - pad.b}px` }, svg);
      let acc = 0;
      data.forEach((s, k) => {
        const h = sy(s[i]); acc += h;
        el("rect", { x, y: H - pad.b - acc, width: w, height: Math.max(0, h - (k < data.length - 1 && h > 2 ? 1 : 0)), rx: k === data.length - 1 ? Math.min(4, w / 3) : 0, fill: series(k) }, col);
      });
      if (labels.length <= 14 || i % 2 === 0) el("text", { x: x + w / 2, y: H - 4, "text-anchor": "middle" }, ax).textContent = l;
      if (!reduced() && !host.dataset.drawn) col.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 620, delay: i * 18, easing: css("--spring-rise") || "ease-out", fill: "backwards" });
      return { col, x, w };
    });
    host.dataset.drawn = "1";
    const tip = tipFor(host);
    svg.addEventListener("pointermove", (e) => {
      const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(labels.length - 1, Math.floor((x - pad.l) / bw)));
      cols.forEach((c, k) => c.col.style.opacity = k === i ? 1 : 0.45);
      tip.innerHTML = tipHTML(labels[i], data.map((v, s) => ({ name: names[s], value: v[i], color: series(s) })).reverse(), format)
        + `<div class="chart-tip__row" style="margin-top:4px;border-top:1px solid var(--border);padding-top:4px">Total<b>${format(totals[i])}</b></div>`;
      placeTip(host, tip, ((cols[i].x + cols[i].w) / W) * r.width, ((H - pad.b - sy(totals[i])) / H) * r.height);
      tip.setAttribute("data-open", "");
    });
    svg.addEventListener("pointerleave", () => { tip.removeAttribute("data-open"); cols.forEach((c) => (c.col.style.opacity = 1)); });
    cols.forEach((c) => (c.col.style.transition = "opacity 150ms"));
  }

  function spark(host, values, color = "var(--series-1)") {
    host.innerHTML = "";
    const W = 96, H = 28, max = Math.max(...values), min = Math.min(...values);
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, width: W, height: H }, host);
    const pts = values.map((v, i) => [(i / (values.length - 1)) * W, H - 3 - ((v - min) / (max - min || 1)) * (H - 6)]);
    el("path", { d: pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(""), fill: "none", stroke: color, "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
    const last = pts[pts.length - 1];
    el("circle", { cx: last[0], cy: last[1], r: 2.5, fill: color }, svg);
  }

  /* Ring — share of a whole, segments in series order */
  function ring(host, values, { size = 132, stroke = 12, label = "", sub = "" } = {}) {
    host.innerHTML = "";
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, total = values.reduce((a, b) => a + b, 0);
    const wrap = document.createElement("div"); wrap.style.cssText = `position:relative;width:${size}px;height:${size}px`;
    const svg = el("svg", { viewBox: `0 0 ${size} ${size}`, width: size, height: size, style: "transform:rotate(-90deg)" }, wrap);
    el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: "var(--muted)", "stroke-width": stroke }, svg);
    let off = 0;
    values.forEach((v, i) => {
      const len = (v / total) * c, gapPx = 2;
      const seg = el("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: series(i), "stroke-width": stroke,
        "stroke-dasharray": `${Math.max(0, len - gapPx)} ${c}`, "stroke-dashoffset": -off, "stroke-linecap": "butt" }, svg);
      if (!reduced()) seg.animate([{ strokeDasharray: `0 ${c}` }, { strokeDasharray: `${Math.max(0, len - gapPx)} ${c}` }], { duration: 800, delay: 120 + i * 90, easing: "cubic-bezier(0.22,0.61,0.36,1)", fill: "backwards" });
      off += len;
    });
    const mid = document.createElement("div");
    mid.style.cssText = "position:absolute;inset:0;display:grid;place-content:center;text-align:center";
    mid.innerHTML = `<div class="t-title num">${label}</div><div class="t-micro t-muted">${sub}</div>`;
    wrap.appendChild(mid); host.appendChild(wrap);
  }

  window.WhirlCharts = { line, bars, spark, ring, fmt };
})();
