/* Kit behaviors: theme, accent, menus, tooltips, dialogs, segmented
   controls, switches, toasts. Plain DOM, one listener per concern. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const { Spring } = window.WhirlMotion;

  /* -- Theme: system by default, eased swap ------------------------------ */
  const media = matchMedia("(prefers-color-scheme: dark)");
  let pref = localStorage.getItem("whirl-kit-theme") || "system";
  function paint(animate) {
    const dark = pref === "dark" || (pref === "system" && media.matches);
    if (animate) { root.classList.add("theme-easing"); setTimeout(() => root.classList.remove("theme-easing"), 320); }
    root.classList.toggle("dark", dark);
    $$("[data-theme-icon]").forEach((el) => (el.hidden = el.dataset.themeIcon !== (dark ? "dark" : "light")));
    document.dispatchEvent(new CustomEvent("whirl:theme"));
  }
  media.addEventListener("change", () => pref === "system" && paint(true));
  paint(false);
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-theme-toggle]");
    if (!t) return;
    pref = root.classList.contains("dark") ? "light" : "dark";
    localStorage.setItem("whirl-kit-theme", pref);
    paint(true);
  });

  /* -- Accent ----------------------------------------------------------- */
  function setAccent(a) {
    if (!a || a === "graphite") root.removeAttribute("data-accent"); else root.dataset.accent = a;
    localStorage.setItem("whirl-kit-accent", a || "graphite");
    $$("[data-accent-pick]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.accentPick === (a || "graphite"))));
    document.dispatchEvent(new CustomEvent("whirl:theme"));
  }
  setAccent(localStorage.getItem("whirl-kit-accent") || "graphite");
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-accent-pick]");
    if (b) setAccent(b.dataset.accentPick);
  });

  /* -- Menus: anchored to their trigger, scale from the trigger edge ----- */
  let openMenu = null;
  function closeMenu() {
    if (!openMenu) return;
    openMenu.menu.removeAttribute("data-open");
    openMenu.trigger.setAttribute("aria-expanded", "false");
    openMenu = null;
  }
  function placeMenu(trigger, menu) {
    const r = trigger.getBoundingClientRect();
    const align = menu.dataset.align || "start";
    const mw = menu.offsetWidth, mh = menu.offsetHeight;
    let top = r.bottom + 6, originY = "top";
    if (top + mh > innerHeight - 8) { top = r.top - mh - 6; originY = "bottom"; }
    let left = align === "end" ? r.right - mw : r.left;
    left = Math.max(8, Math.min(left, innerWidth - mw - 8));
    menu.style.top = `${top}px`; menu.style.left = `${left}px`;
    menu.style.transformOrigin = `${align === "end" ? "right" : "left"} ${originY}`;
  }
  document.addEventListener("pointerdown", (e) => {
    const trigger = e.target.closest("[data-menu]");
    if (trigger) {
      const menu = document.getElementById(trigger.dataset.menu);
      const same = openMenu && openMenu.menu === menu;
      closeMenu();
      if (same) return;
      placeMenu(trigger, menu);
      menu.setAttribute("data-open", "");
      trigger.setAttribute("aria-expanded", "true");
      openMenu = { trigger, menu };
      return;
    }
    if (openMenu && !e.target.closest(".menu")) closeMenu();
  });
  document.addEventListener("click", (e) => {
    const item = e.target.closest(".menu .menu__item");
    if (item && openMenu) { const label = item.dataset.toast; closeMenu(); if (label) toast(label); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeMenu(); closeDialog(); } });
  addEventListener("resize", closeMenu);
  addEventListener("scroll", closeMenu, true);

  /* -- Tooltips: 500ms warm-up, instant once warm (like the app) -------- */
  const tip = document.createElement("div");
  tip.className = "tooltip"; tip.setAttribute("role", "tooltip");
  document.body.appendChild(tip);
  let tipTimer = 0, warmUntil = 0;
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t || e.pointerType !== "mouse") return;
    clearTimeout(tipTimer);
    const show = () => {
      tip.textContent = t.dataset.tip;
      const r = t.getBoundingClientRect();
      const below = t.dataset.tipSide === "bottom";
      const right = t.dataset.tipSide === "right";
      tip.style.left = `${right ? r.right + 8 : r.left + r.width / 2 - tip.offsetWidth / 2}px`;
      tip.style.top = `${right ? r.top + r.height / 2 - tip.offsetHeight / 2 : below ? r.bottom + 8 : r.top - tip.offsetHeight - 8}px`;
      tip.style.transformOrigin = right ? "left center" : below ? "center top" : "center bottom";
      tip.setAttribute("data-open", "");
    };
    performance.now() < warmUntil ? show() : (tipTimer = setTimeout(show, 500));
  });
  document.addEventListener("pointerout", (e) => {
    const t = e.target.closest("[data-tip]");
    if (!t || t.contains(e.relatedTarget)) return;
    clearTimeout(tipTimer);
    if (tip.hasAttribute("data-open")) warmUntil = performance.now() + 400;
    tip.removeAttribute("data-open");
  });

  /* -- Dialog ------------------------------------------------------------ */
  let scrim = null, openDialog = null;
  function closeDialog() {
    if (!openDialog) return;
    openDialog.removeAttribute("data-open"); scrim?.removeAttribute("data-open"); openDialog = null;
  }
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-dialog]");
    if (t) {
      if (!scrim) { scrim = document.createElement("div"); scrim.className = "scrim"; document.body.appendChild(scrim); scrim.addEventListener("click", closeDialog); }
      openDialog = document.getElementById(t.dataset.dialog);
      scrim.setAttribute("data-open", ""); openDialog.setAttribute("data-open", "");
      openDialog.querySelector("[autofocus], .btn--primary, .btn")?.focus();
      return;
    }
    const c = e.target.closest("[data-dialog-close]");
    if (c) { const label = c.dataset.toast; closeDialog(); if (label) toast(label); }
  });

  /* -- Switches ---------------------------------------------------------- */
  document.addEventListener("click", (e) => {
    const s = e.target.closest(".switch");
    if (s) s.setAttribute("aria-checked", String(s.getAttribute("aria-checked") !== "true"));
  });

  /* -- Segmented: the thumb rides a spring, so rapid clicks re-target from
     wherever it is right now instead of restarting. -------------------- */
  $$(".segmented").forEach((seg) => {
    const thumb = document.createElement("span");
    thumb.className = "segmented__thumb"; seg.prepend(thumb);
    const x = new Spring(0, { stiffness: 560, damping: 40, mass: 1, onUpdate: (v) => (thumb.style.transform = `translateX(${v}px)`) });
    const w = new Spring(0, { stiffness: 560, damping: 40, mass: 1, onUpdate: (v) => (thumb.style.width = `${v}px`) });
    const sync = (animate) => {
      const on = $("[aria-pressed=true]", seg) || $("button", seg);
      const left = on.offsetLeft, width = on.offsetWidth;
      animate ? (x.to(left), w.to(width)) : (x.set(left), w.set(width));
    };
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", seg).forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      sync(true);
      seg.dispatchEvent(new CustomEvent("change", { detail: b.dataset.value, bubbles: true }));
    });
    requestAnimationFrame(() => sync(false));
    document.fonts?.ready.then(() => sync(false));
  });

  /* -- Toasts: rise in on a spring, drift out the way they came --------- */
  let stack = null;
  function toast(text, icon = "check") {
    if (!stack) { stack = document.createElement("div"); stack.className = "toast-stack"; document.body.appendChild(stack); }
    const el = document.createElement("div");
    el.className = "toast"; el.setAttribute("role", "status");
    el.innerHTML = `${window.WhirlIcons?.[icon] || ""}<span>${text}</span>`;
    stack.appendChild(el);
    const y = new Spring(24, { stiffness: 420, damping: 34, mass: 0.9, onUpdate: (v) => { el.style.translate = `0 ${v}px`; el.style.opacity = String(Math.max(0, 1 - v / 24)); } });
    y.set(24); y.to(0);
    setTimeout(() => { y.onRest = () => el.remove(); y.to(24); }, 2600);
  }
  window.WhirlKit = { toast, setAccent };
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-toast]:not(.menu__item):not([data-dialog-close])");
    if (t) toast(t.dataset.toast);
  });
})();
