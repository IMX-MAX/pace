import { readFileSync } from "node:fs";
// End-to-end flow against a running `next start` and the real Neon database:
// sign up → onboarding → new job → quote → client approval → change → decision → photo → bill.
// Usage: SITE_URL=http://localhost:3100 bun scripts/e2e.mjs
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const stamp = Date.now();
const email = `qa+${stamp}@pace-test.dev`;
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const client = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const errors = [];
for (const p of [page]) {
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 200)}`));
}
const cont = () => page.locator("button:has-text('Continue'):visible").click();

/** Picks an option in the in-app Select. */
async function pickOption(scope, label, text) {
  await page.click(`${scope} [role=combobox][aria-label="${label}"]`);
  await page.locator(".select__menu[data-open] [role=option]", { hasText: text }).first().click();
}

/** Picks a day in the in-app DatePicker, paging months until it is shown. */
async function pickDate(scope, label, iso) {
  await page.click(`${scope} .datepick__btn[aria-label="${label}"]`);
  const menu = page.locator(".datepick__menu[data-open]");
  for (let i = 0; i < 36; i++) {
    const day = menu.locator(`[data-iso="${iso}"]:not([data-outside])`);
    if (await day.count()) return day.click();
    const shown = await menu.locator("[data-iso]:not([data-outside])").first().getAttribute("data-iso");
    await menu.locator(`button[aria-label="${shown < iso ? "Next" : "Previous"} month"]`).click();
  }
  throw new Error(`date ${iso} not reachable`);
}
const step = (s) => console.log(`✓ ${s}`);
const expectText = async (p, text) => {
  await p.getByText(text, { exact: false }).locator("visible=true").first().waitFor({ timeout: 15000 });
};

try {
  await page.goto(`${base}/app`);
  await page.waitForURL(/sign-in/);
  step("signed-out /app redirects to sign-in");

  await page.goto(`${base}/sign-up`);
  await page.fill('input[name="name"]', "Sam Ortiz");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "short");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(400);
  await page.fill('input[name="password"]', "pace-qa-password-1");
  await page.click('button[type="submit"]');
  await page.waitForURL(/onboarding$/, { timeout: 20000 });
  step("sign up → onboarding");

  await page.fill('input[name="company"]', "Northline QA Renovations");
  await pickOption("form", "Trade", "Kitchen & bath");
  await page.fill('input[name="city"]', "Toronto");
  await page.click('button[type="submit"]');
  await page.waitForURL(/onboarding\/job/, { timeout: 20000 });
  step("company created → first job step");

  await page.fill('input[name="clientName"]', "Maria Alvarez");
  await page.fill('input[name="clientEmail"]', "maria@example.com");
  await cont();
  await page.fill('input[name="name"]', "Kitchen refresh");
  await page.fill('input[name="address"]', "41 Linden Ave, Toronto");
  await pickDate("form", "Start date", "2026-12-07");
  await pickDate("form", "Target finish", "2026-12-20");
  await expectText(page, "Kitchen refresh");
  await cont();
  await page.click('button[role="radio"]:has-text("Kitchen")');
  await page.click("text=Create job and build the quote");
  await page.waitForURL(/projects\/.+\/quote/, { timeout: 20000 });
  const projectId = page.url().split("/projects/")[1].split("/")[0];
  step(`job created from Kitchen scope (${projectId})`);

  const prices = page.locator('input[aria-label="Unit price"]');
  await prices.first().waitFor();
  const n = await prices.count();
  for (let i = 0; i < n; i++) await prices.nth(i).fill(String(100 + i * 50));
  await page.waitForSelector("text=Draft saved", { timeout: 15000 });
  step(`quote autosaved with ${n} priced lines`);

  await page.click("button:has-text('Send to Maria')");
  await page.waitForURL(new RegExp(`projects/${projectId}$`), { timeout: 20000 });
  const quoteTotal = await page.locator(".qline .t-ui").last().textContent();
  step(`quote sent, total ${quoteTotal}`);

  await page.goto(`${base}/app`);
  await expectText(page, "Quotes awaiting approval");
  await expectText(page, "Not opened");
  step("dashboard shows quote awaiting approval");

  const href = await page.evaluate(async (id) => (await fetch(`/app/projects/${id}`)).text(), projectId);
  const token = href.match(/\/p\/([A-Za-z0-9_-]{20,})/)?.[1];
  if (!token) throw new Error("no client token in project page");

  const cp = await client.newPage();
  cp.on("pageerror", (e) => errors.push(`client pageerror: ${e.message}`));
  await cp.goto(`${base}/p/${token}`);
  await expectText(cp, "Your quote");
  await cp.click("button:has-text('Approve quote')");
  await cp.click(".dialog--confirm[data-open] button:has-text('Approve quote')");
  await expectText(cp, "Your total");
  step("client approved quote on phone");

  await page.goto(`${base}/app/projects/${projectId}?tab=schedule`);
  for (const [name, s, e] of [["Demolition", "2026-12-07", "2026-12-08"], ["Electrical rough-in", "2026-12-09", "2026-12-11"]]) {
    await page.click("button:has-text('Add phase')");
    await page.fill('.dialog[data-open] input[name="name"]', name);
    await pickDate(".dialog[data-open]", "Starts", s);
    await pickDate(".dialog[data-open]", "Ends", e);
    await page.click(".dialog[data-open] button[type=submit]");
    await page.locator(".tabs-panel:not([hidden]) .sb__name", { hasText: name }).first().waitFor();
  }
  step("added 2 phases");

  // Clicking a tab has to change the panel, not just the address.
  for (const [tab, heading] of [["Photos", "Progress photos"], ["Messages", "Messages with"], ["Schedule", "Schedule"]]) {
    await page.locator('[aria-label="Project sections"]').getByText(tab, { exact: true }).click();
    await page.locator(".tabs-panel:not([hidden]) h3", { hasText: heading }).first().waitFor({ timeout: 5000 });
  }
  step("job tabs switch on click");

  await page.goto(`${base}/app/projects/${projectId}?tab=changes`);
  await page.click("button:has-text('Send a change')");
  await page.fill('.dialog[data-open] input[name="title"]', "Two extra island outlets");
  await page.fill('.dialog[data-open] input[name="amount"]', "420");
  await page.fill('.dialog[data-open] input[name="days"]', "1");
  await page.click(".dialog[data-open] button[type=submit]");
  await expectText(page, "CO-1");
  await page.click("button:has-text('Ask the client')");
  await page.fill('.dialog[data-open] input[name="title"]', "Pick a grout color");
  await page.fill('.dialog[data-open] input[name="options"]', "Bright white, Warm grey, Charcoal");
  await page.click(".dialog[data-open] button[type=submit]");
  await expectText(page, "Pick a grout color");
  step("sent CO-1 (+$420, +1 day) and asked a decision");

  await page.goto(`${base}/app/projects/${projectId}?tab=money`);
  await page.locator("button:has-text('Add cost')").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.click("button:has-text('Add cost')");
  await page.click("text=Enter manually");
  await page.fill('.side-panel label:has-text("Vendor") input', "SecretVendorQA");
  await page.fill('.side-panel input[placeholder="2×4 stud, 8 ft"]', "Cabinet hardware");
  await page.fill('.side-panel input[placeholder="0.00"]', "1284.50");
  await page.click(".side-panel button:has-text('Save receipt')");
  await expectText(page, "SecretVendorQA");
  await page.goto(`${base}/app/projects/${projectId}`);
  await page.click("button:has-text('New note')");
  await page.waitForURL(/\/notes\//);
  await page.fill(".note-doc__title", "Site rules");
  await page.locator(".note-doc .ProseMirror").click();
  await page.keyboard.type("PrivateNoteQA keep saw work to mornings");
  await page.locator(".note-status", { hasText: "Saved" }).waitFor({ timeout: 15000 });
  await page.waitForTimeout(1200);
  await page.locator(".note-status", { hasText: "Saved" }).waitFor({ timeout: 15000 });
  await page.goto(`${base}/app/projects/${projectId}`);
  await expectText(page, "PrivateNoteQA");
  step("added private cost and note");

  await page.goto(`${base}/app/projects/${projectId}?tab=photos`);
  const png = readFileSync(new URL("./fixtures/site.png", import.meta.url));
  await page.fill('input[aria-label="Caption"]', "Demo done");
  await page.setInputFiles('.tabs-panel:not([hidden]) input[type="file"]', { name: "site.png", mimeType: "image/png", buffer: png });
  await expectText(page, "Demo done");
  step("posted photo");

  await cp.reload();
  const html = await cp.content();
  if (html.includes("SecretVendorQA") || html.includes("PrivateNoteQA")) throw new Error("PRIVATE DATA LEAKED to client link");
  step("client link has no private costs or notes");
  await expectText(cp, "Two extra island outlets");
  await cp.click("button:has-text('Warm grey')");
  await expectText(cp, "Saved: Warm grey");
  await cp.click("button:has-text('Approve'):not(:has-text('quote'))");
  await expectText(cp, "Approved. Your total is now");
  const photoOk = await cp.evaluate(() => [...document.querySelectorAll(".photo img")].every((i) => i.complete && i.naturalWidth > 0));
  if (!photoOk) throw new Error("photo failed to load on client link");
  step("client picked grout, approved CO-1, sees photo");

  await cp.click(".chat-btn");
  for (const text of ["Can we start at 9 on Monday?", "Also, parking is on the street.", "Thanks!"]) {
    await cp.fill(".chat-pop .thread__input", text);
    await cp.click(".chat-pop button[aria-label='Send message']");
    await cp.locator(".chat-pop .bubble:not([data-pending])", { hasText: text }).waitFor();
  }
  await page.goto(`${base}/app`);
  const unread = await page.locator(".bell__count:visible").textContent();
  if (!unread || Number(unread.replace("+", "")) < 3) throw new Error(`expected bell notifications, got ${unread}`);
  await page.locator(".bell__btn:visible").click();
  await expectText(page, "3 new messages on");
  const messagePings = await page.locator(".bell__menu[data-open] .bell__item[data-kind='message']").count();
  if (messagePings !== 1) throw new Error(`expected 1 grouped message notification, got ${messagePings}`);
  const grouped = page.locator(".bell__menu[data-open] .bell__row", { hasText: "3 new messages on" });
  await grouped.hover();
  await grouped.locator(".bell__dismiss").click();
  await grouped.waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  await page.goto(`${base}/app/projects/${projectId}?tab=messages`);
  await expectText(page, "Can we start at 9 on Monday?");
  await page.fill(".tabs-panel:not([hidden]) .thread__input", "Yes, 9 works. See you then.");
  await page.click(".tabs-panel:not([hidden]) button[aria-label='Send message']");
  await page.locator(".bubble:not([data-pending])", { hasText: "Yes, 9 works" }).waitFor();
  await cp.reload();
  await cp.click(".chat-btn");
  await expectText(cp, "Yes, 9 works. See you then.");
  step(`messages both ways, bell showed ${unread} unread`);

  await page.goto(`${base}/app/settings/client-link`);
  await page.fill('textarea[name="portalWelcome"]', "WelcomeQA thanks for choosing us");
  await page.locator('label.toggle-row:has-text("Photos") input').uncheck();
  await page.click("form:has(textarea[name=portalWelcome]) button[type=submit]");
  await expectText(page, "Saved");
  await cp.reload();
  await expectText(cp, "WelcomeQA thanks for choosing us");
  if (await cp.locator("h3:has-text('Latest photos')").count()) throw new Error("photos should be hidden on client link");
  step("settings: welcome message and hidden photos reach the client link");

  const otherToken = await fetch(`${base}/api/photos/00000000-0000-0000-0000-000000000000?t=${token}`);
  if (otherToken.status !== 404) throw new Error("photo route should 404 for unknown id");

  await page.goto(`${base}/app/projects/${projectId}/bill`);
  await page.click("button:has-text('Draw up final bill')");
  await expectText(page, "Matches the agreed total");
  await expectText(page, "CO-1");
  await page.click("button:has-text('Send to Maria')");
  await page.click(".dialog--confirm[data-open] button:has-text('Send bill')");
  await expectText(page, "Sent");
  step("final bill drawn, reconciled and sent");

  await page.click("button:has-text('Record payment')");
  await page.fill('.dialog[data-open] input[name="label"]', "Deposit");
  await page.fill('.dialog[data-open] input[name="amount"]', "500");
  await page.click(".dialog[data-open] button[type=submit]");
  await expectText(page, "Deposit");
  for (const [who, path] of [[page, `/app/projects/${projectId}/print/bill`], [cp, `/p/${token}/print/bill`], [cp, `/p/${token}/print/quote`]]) {
    await who.goto(`${base}${path}`);
    await who.locator(".paper__sums [data-big]").waitFor();
  }
  await expectText(cp, "Payment schedule");
  step("payment recorded, bill and quote open as paper");

  for (const r of ["/app", "/app/quotes", "/app/schedule", "/app/clients", "/app/settings", `/app/projects/${projectId}`]) {
    await page.goto(`${base}${r}`);
    await page.waitForLoadState("networkidle");
  }
  await expectText(page, "Kitchen refresh");
  step("all contractor pages load");
  console.log(JSON.stringify({ projectId, token, email }));
} catch (e) {
  console.error("✗", e.message);
  await page.screenshot({ path: "shots/e2e-fail.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `errors:\n${errors.join("\n")}` : "no runtime errors");
  await ctx.close();
  await client.close();
}
