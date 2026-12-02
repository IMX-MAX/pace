/* Nav: a pill that glides to the hovered link and rests on the section
   you're reading. */
(function () {
  const links = document.querySelector(".lnav__links");
  if (!links) return;
  const pill = links.querySelector(".lnav__pill"), anchors = [...links.querySelectorAll("a")];
  let active = null;
  const moveTo = (a) => {
    if (!a) { pill.classList.remove("on"); return; }
    pill.style.setProperty("--pl", `${a.offsetLeft}px`); pill.style.setProperty("--pw", `${a.offsetWidth}px`); pill.classList.add("on");
  };
  const onOver = (e) => { const a = e.target.closest("a"); if (a) moveTo(a); };
  const onLeave = () => moveTo(active);
  links.addEventListener("pointerover", onOver);
  links.addEventListener("pointerleave", onLeave);

  const targets = anchors.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      active = anchors.find((a) => a.getAttribute("href") === `#${e.target.id}`) || null;
      anchors.forEach((a) => a.toggleAttribute("aria-current", a === active));
      if (!links.matches(":hover")) moveTo(active);
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  targets.forEach((t) => io.observe(t));
  const top = new IntersectionObserver(([e]) => { if (e.isIntersecting) { active = null; anchors.forEach((a) => a.removeAttribute("aria-current")); if (!links.matches(":hover")) moveTo(null); } }, { threshold: 0.4 });
  const hero = document.querySelector("#top"); if (hero) top.observe(hero);

  window.PaceNav = { dispose: () => { io.disconnect(); top.disconnect(); links.removeEventListener("pointerover", onOver); links.removeEventListener("pointerleave", onLeave); } };
})();
