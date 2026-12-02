// Screenshots of the in-app controls (select, date picker, stepper, color picker, inline errors) for the last E2E account.
// Usage: bun scripts/shots-controls.mjs <email> <projectId>
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const [email, projectId] = process.argv.slice(2);
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => (errors.push(`native dialog: ${d.type()}`), d.dismiss()));

await page.goto(`${base}/sign-in`);
await page.fill('input[name="email"]', email);
await page.fill('input[name="password"]', "pace-qa-password-1");
await page.click("button[type=submit]");
await page.waitForURL(/\/app/);

const proj = `/app/projects/${projectId}`;
const shots = [
  ["date-picker", `${proj}?tab=schedule`, async () => { await page.click("button:has-text('Add phase')"); await page.waitForTimeout(300); await page.click('.dialog[data-open] .datepick__btn[aria-label="Starts"]'); await page.keyboard.press("ArrowRight"); }],
  ["inline-error", `${proj}?tab=schedule`, async () => { await page.click("button:has-text('Add phase')"); await page.waitForTimeout(300); await page.click(".dialog[data-open] button[type=submit]"); }],
  ["stepper", proj, async () => { await page.click("button:has-text('Send a change')"); await page.waitForTimeout(300); await page.click('.dialog[data-open] button[aria-label="Increase"]'); }],
  ["select", "/app/settings", async () => page.click('[role=combobox][aria-label="Trade"]')],
  ["color-picker", "/app/settings", async () => page.click('button[aria-label="Custom color"]')],
  ["demo-select", "/demo", async () => page.click('[role=combobox][aria-label="Crew size"]')],
];

for (const theme of ["light", "dark"]) {
  for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "phone"]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ colorScheme: theme });
    for (const [name, path, before] of shots) {
      await page.goto(`${base}${path}`);
      await page.evaluate((t) => { localStorage.setItem("theme", t); document.documentElement.classList.toggle("dark", t === "dark"); }, theme);
      await page.waitForLoadState("networkidle");
      try { await before(); } catch (e) { errors.push(`${name} ${tag}: ${e.message.split("\n")[0]}`); }
      await page.waitForTimeout(450);
      if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) errors.push(`overflow: ${name} ${tag} ${theme}`);
      await page.screenshot({ path: `/home/ubuntu/shots/controls-${name}-${tag}-${theme}.png` });
    }
  }
}
console.log(errors.length ? errors.join("\n") : "no errors");
await browser.close();
