// Screenshots of the contractor app and client link for the last E2E account, light/dark, desktop/phone.
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const [email, projectId, token] = process.argv.slice(2);
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));

await page.goto(`${base}/sign-in`);
await page.fill('input[name="email"]', email);
await page.fill('input[name="password"]', "pace-qa-password-1");
await page.click("button[type=submit]");
await page.waitForURL(/\/app/);

/* Visible text whose color is under 3:1 against the nearest opaque background. */
function lowContrast() {
  const rgb = (c) => { const m = c.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0, 0]; return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bg = (el) => { for (let e = el; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.a > 0.9) return c; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const out = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement; const t = n.textContent.trim();
    if (!el || !t || el.closest("[hidden],[aria-hidden=true],input[type=hidden]")) continue;
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    if (cs.visibility === "hidden" || +cs.opacity < 0.5 || !r.width || r.bottom < 0 || r.top > innerHeight) continue;
    const fg = rgb(cs.color); if (fg.a < 0.3) continue;
    const a = lum(fg), b = lum(bg(el)); const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (ratio < 3) out.add(`${t.slice(0, 30)} (${ratio.toFixed(2)}) .${[...el.classList].join(".")}`);
  }
  return [...out].slice(0, 12);
}

const shots = [
  ["dashboard-bell", "/app", async () => page.locator(".bell__btn:visible").click()],
  ["project-messages", `/app/projects/${projectId}?tab=messages`],
  ["project-add-phase", `/app/projects/${projectId}?tab=schedule`, async () => { await page.click("button:has-text('Add phase')"); await page.waitForTimeout(300); await page.click(".dialog[data-open] .icon-pick__btn"); }],
  ["project-confirm", `/app/projects/${projectId}?tab=schedule`, async () => page.locator("button[aria-label='Remove phase']").first().click({ force: true })],
  ["settings", "/app/settings"],
  ["settings-client-link", "/app/settings/client-link"],
  ["settings-account", "/app/settings/account"],
  ["settings-delete", "/app/settings/account/delete"],
  ["new-job", "/app/projects/new"],
  ["note", `/app/projects/${projectId}?tab=quote`, async () => {
    const href = await page.locator("a[href*='/notes/']").first().getAttribute("href");
    if (href) { await page.goto(`${base}${href}`); await page.locator(".note-doc .ProseMirror").waitFor(); }
  }],
  ["client-link", `/p/${token}`],
];

for (const theme of ["light", "dark"]) {
  for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "phone"]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    await page.evaluate((t) => localStorage.setItem("theme", t), theme);
    for (const [name, path, before] of shots) {
      if (tag === "phone" && name.startsWith("project-") && name !== "project-messages") continue;
      await page.goto(`${base}${path}`);
      await page.evaluate((t) => document.documentElement.classList.toggle("dark", t === "dark"), theme);
      await page.waitForLoadState("networkidle");
      if (before) await before().catch((e) => errors.push(`step failed: ${name}: ${e.message.split("\n")[0]}`));
      await page.waitForTimeout(500);
      await page.waitForLoadState("networkidle").catch(() => {});
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1).catch(() => false);
      if (overflow) errors.push(`horizontal overflow: ${name} ${tag} ${theme}`);
      const low = await page.evaluate(lowContrast).catch((e) => [`check failed: ${e.message.split("\n")[0]}`]);
      for (const l of low) errors.push(`low contrast ${name} ${tag} ${theme}: ${l}`);
      await page.screenshot({ path: `shots/app-${name}-${tag}-${theme}.png` });
    }
  }
}
console.log(errors.length ? errors.join("\n") : "no errors, no overflow");
await ctx.close();
await browser.close();
