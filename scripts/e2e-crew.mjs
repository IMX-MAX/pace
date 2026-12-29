// The time clock and the client page editor against a running `next start`.
// Usage: SITE_URL=http://localhost:3100 ACCT="email projectId token" bun scripts/e2e-crew.mjs
import { chromium } from "playwright-core";
import { until } from "./e2e-until.mjs";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const stamp = Date.now();
// A name of its own each run, so it can run twice on the same company
const who = `Jo ${stamp}`;
const browser = await chromium.connectOverCDP("http://localhost:29229");
const errors = [];
const step = (s) => console.log(`✓ ${s}`);
const fail = (s) => { throw new Error(s); };
const open = async (viewport) => {
  const page = await (await browser.newContext({ viewport })).newPage();
  page.setDefaultTimeout(15000);
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  return page;
};
const see = (p, t) => p.getByText(t, { exact: false }).locator("visible=true").first().waitFor();
const page = await open({ width: 1440, height: 900 });
const crew = await open({ width: 390, height: 844 });
const client = await open({ width: 390, height: 844 });

try {
  const [email, projectId, token] = process.env.ACCT.split(" ");
  await page.goto(`${base}/sign-in`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "pace-qa-password-1");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/app/);

  // Invite someone who only clocks in
  await page.goto(`${base}/app/settings/team`);
  const crewEmail = `crew+${stamp}@pace-test.dev`;
  await page.fill('input[type="email"]', crewEmail);
  await page.click('.team-invite [role=combobox]');
  await page.locator(".select__menu[data-open] [role=option]", { hasText: "Crew" }).click();
  await page.evaluate(() => { navigator.clipboard.writeText = async (t) => void (window.copied = t); });
  await page.click(".team-invite button[type=submit]");
  await see(page, "Pending invitations");
  const link = await until(page, () => window.copied);
  await crew.goto(link);
  await crew.getByRole("button", { name: /create|sign up/i }).or(crew.getByRole("link", { name: /create|sign up/i })).first().click();
  await crew.waitForURL(/sign-up/);
  await crew.fill('input[name="name"]', who);
  await crew.fill('input[name="email"]', crewEmail);
  await crew.fill('input[name="password"]', "pace-qa-password-1");
  await crew.click('button[type="submit"]');
  await crew.waitForURL((u) => !u.pathname.startsWith("/sign-up"));
  const join = crew.getByRole("button", { name: /join/i });
  if (await join.waitFor({ timeout: 6000 }).then(() => true, () => false)) await join.click();
  await crew.waitForURL(/\/app\/hours/);
  step("crew invite lands on the clock");

  // Crew can't reach anything else
  for (const path of ["", "/quotes", "/clients", "/schedule", "/settings/team", `/projects/${projectId}`, `/projects/${projectId}/client-page`]) {
    await crew.goto(`${base}/app${path}`);
    await crew.waitForURL(/\/app\/hours$/);
  }
  const blocked = await crew.evaluate(async () => Promise.all(["/api/export", "/api/hours?week=2026-12-21"].map(async (u) => (await fetch(u)).status)));
  if (blocked.some((s) => s < 400)) fail(`crew got ${blocked}`);
  if (/\$\d/.test(await crew.locator("body").innerText())) fail("crew sees money");
  step("crew is kept to their hours");

  await crew.goto(`${base}/app/hours`);
  await crew.click(".clock__go");
  await see(crew, "Started at");
  await crew.click("button:has-text('Break')");
  await see(crew, "On a break");
  await crew.click("button:has-text('Back to work')");
  await crew.locator("button:has-text('Break')").waitFor();
  await page.goto(`${base}/app/hours`);
  await page.locator(".working", { hasText: who }).waitFor();
  await crew.click("button:has-text('Stop')");
  await crew.fill(".clock__form input", "Hung the doors");
  await crew.click("button:has-text('Save my hours')");
  await see(crew, "Where are you working?");
  step("start, break, stop, and the office sees who's working");

  // Hourly cost, then hours added by hand turn into a labour cost
  await page.goto(`${base}/app/settings/team`);
  await page.fill(`input[aria-label="${who}'s hourly cost"]`, "40");
  await page.keyboard.press("Enter");
  await see(page, "Hourly cost saved");
  await page.goto(`${base}/app/hours`);
  await page.click("button:has-text('Add hours')");
  const dlg = page.locator(".dialog[data-open]");
  await dlg.locator('[role=combobox][aria-label="Who"]').click();
  await page.locator(".select__menu[data-open] [role=option]", { hasText: who }).click();
  const day = await page.evaluate(() => new Date(Date.now() - 864e5).toISOString().slice(0, 10));
  await dlg.locator('.datepick__btn').click();
  const menu = page.locator(".datepick__menu[data-open]");
  if (!(await menu.locator(`[data-iso="${day}"]`).count())) await menu.locator('button[aria-label="Previous month"]').click();
  await menu.locator(`[data-iso="${day}"]`).click();
  await dlg.locator("button[type=submit]").click();
  await see(page, "Hours saved");
  await dlg.waitFor({ state: "hidden" });
  await page.click("button:has-text('Add hours')");
  await dlg.locator('[role=combobox][aria-label="Who"]').click();
  await page.locator(".select__menu[data-open] [role=option]", { hasText: who }).click();
  await dlg.locator('.datepick__btn').click();
  if (!(await menu.locator(`[data-iso="${day}"]`).count())) await menu.locator('button[aria-label="Previous month"]').click();
  await menu.locator(`[data-iso="${day}"]`).click();
  await dlg.locator("button[type=submit]").click();
  await see(page, "already has hours at that time");
  await page.keyboard.press("Escape");
  const sheet = await page.evaluate(async (d) => (await fetch(`/api/hours?week=${d}`)).text(), day);
  if (!sheet.split("\n").some((l) => l.includes(who) && l.includes("08:00,16:30,30,8,40,320"))) fail(`payroll file: ${sheet.slice(0, 400)}`);
  step("hours by hand, no double booking, and 8 hours at $40 comes to $320 in the payroll file");

  // The client page editor
  await page.goto(`${base}/app/projects/${projectId}/client-page`);
  await page.click(".cpage__add button:has-text('Note')");
  await page.fill(".cblock__form input", "Site hours");
  await page.fill(".cblock__form textarea", "We work 8 to 4:30.\nPlease keep the drive clear.");
  await see(page, "Not published yet");
  await page.frameLocator(".cpage__screen iframe").getByText("Please keep the drive clear").waitFor();
  await client.goto(`${base}/p/${token}`);
  await client.locator(".client__hero").waitFor();
  if (await client.getByText("Site hours").count()) fail("draft reached the client");
  await client.goto(`${base}/p/${token}?draft=1`);
  await client.locator(".client__hero").waitFor();
  if (await client.getByText("Site hours").count()) fail("draft shown to someone signed out");
  await page.locator('[aria-label="Hide Timeline"]').click();
  await page.click(".cpage__add button:has-text('PDF or file')");
  await page.setInputFiles(".cblock__form input[type=file]", { name: "drawings.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj trailer<</Root 1 0 R>>") });
  await see(page, "Publishing shares drawings.pdf");
  await page.click(".cpage__add button:has-text('Link')");
  await page.locator(".cblock__form input").nth(1).fill("javascript:alert(1)");
  await see(page, "doesn't look like a web address");
  await page.locator(".cblock__form input").nth(1).fill("example.com/tiles");
  const order = () => page.locator(".cblock").evaluateAll((l) => l.map((x) => x.querySelector("b").textContent));
  const was = await order();
  const grip = await page.locator(".cblock__grip").nth(0).boundingBox();
  await page.mouse.move(grip.x + 10, grip.y + 20);
  await page.mouse.down();
  await page.mouse.move(grip.x + 10, grip.y + 90, { steps: 6 });
  await page.mouse.move(grip.x + 10, grip.y + 150, { steps: 6 });
  await page.mouse.up();
  const now = await order();
  if (now[0] === was[0] || now.length !== was.length) fail(`drag did nothing: ${was} -> ${now}`);
  await page.waitForTimeout(900);
  await page.click(".topbar button:has-text('Publish')");
  await see(page, "Your client's page is updated");
  await client.goto(`${base}/p/${token}`);
  await see(client, "Please keep the drive clear");
  await see(client, "drawings.pdf");
  if (await client.locator(".client__timeline").count()) fail("hidden timeline still shows");
  if (await client.locator("a[href^='javascript']").count()) fail("unsafe link got through");
  const pdf = await client.evaluate(async () => { const a = [...document.querySelectorAll("a[href^='/api/files']")][0]; const r = await fetch(a.href); return [r.status, r.headers.get("content-type")]; });
  if (pdf[0] !== 200) fail(`file ${pdf}`);
  step("client page: draft stays private, then notes, a PDF, a link and a new order go live");

  if (errors.length) fail(`page errors: ${errors.join(" | ")}`);
  console.log("ALL GOOD");
} catch (e) {
  await page.screenshot({ path: "/tmp/e2e-crew-office.png" });
  await crew.screenshot({ path: "/tmp/e2e-crew-phone.png" });
  await client.screenshot({ path: "/tmp/e2e-crew-client.png" });
  console.error("✗", e.message.slice(0, 700), errors.slice(0, 3));
  process.exitCode = 1;
}
await browser.close();
