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

const shots = [
  ["dashboard-bell", "/app", async () => page.locator(".bell__btn:visible").click()],
  ["project-messages", `/app/projects/${projectId}?tab=messages`],
  ["project-add-phase", `/app/projects/${projectId}?tab=schedule`, async () => { await page.click("button:has-text('Add phase')"); await page.waitForTimeout(300); await page.click(".dialog[data-open] .icon-pick__btn"); }],
  ["project-confirm", `/app/projects/${projectId}?tab=schedule`, async () => page.locator("button[aria-label='Remove phase']").first().click({ force: true })],
  ["settings", "/app/settings"],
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
      if (before) await before();
      await page.waitForTimeout(500);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      if (overflow) errors.push(`horizontal overflow: ${name} ${tag} ${theme}`);
      await page.screenshot({ path: `shots/app-${name}-${tag}-${theme}.png` });
    }
  }
}
console.log(errors.length ? errors.join("\n") : "no errors, no overflow");
await ctx.close();
await browser.close();
