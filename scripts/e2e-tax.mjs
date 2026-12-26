// The tax switch and the GST/HST number, end to end: every place that adds or names tax follows Preferences,
// a price the client already approved never moves, and an editor left open can't put tax back.
// Usage: SITE_URL=http://localhost:3100 node scripts/e2e-tax.mjs
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const email = `rate+${Date.now()}@pace-test.dev`;
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
ctx.setDefaultTimeout(12000);
phone.setDefaultTimeout(12000);
const page = await ctx.newPage();
const cp = await phone.newPage();
const errors = [];
for (const p of [page, cp]) {
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
}
const step = (s) => console.log(`✓ ${s}`);
const see = (p, text) => p.getByText(text, { exact: false }).locator("visible=true").first().waitFor();
const words = async (p, url) => {
  if (url) await p.goto(url);
  await p.waitForLoadState("networkidle").catch(() => {});
  return (await p.locator("body").innerText()).replace(/\s+/g, " ");
};
const must = (text, re, what) => { if (!re.test(text)) throw new Error(`${what}: expected ${re}`); };
const mustNot = (text, re, what) => { const m = text.match(re); if (m) throw new Error(`${what}: still says "${text.slice(Math.max(0, m.index - 40), m.index + 40)}"`); };
const TAX = /\btax\b|\bHST\b/i;
const save = async () => {
  await page.click(".settings-body button[type=submit], form button[type=submit]:visible");
  await see(page, "saved");
};
const flip = async (name, on) => {
  const box = page.locator(`input[name=${name}]`);
  if ((await box.isChecked()) !== on) await page.locator(".toggle-row", { has: box }).click();
  if ((await box.isChecked()) !== on) throw new Error(`the ${name} switch didn't move`);
};
const setTax = async (on) => {
  await page.goto(`${base}/app/settings/preferences`);
  await flip("taxEnabled", on);
  await save();
};

try {
  await page.goto(`${base}/sign-up`);
  await page.fill('input[name="name"]', "Sam Ortiz");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "pace-qa-password-1");
  await page.click('button[type="submit"]');
  await page.waitForURL(/onboarding$/);
  await page.fill('input[name="company"]', "Northline Renovations");
  await page.fill('input[name="city"]', "Toronto");
  await page.click('button[type="submit"]');
  await page.waitForURL(/onboarding\/job/);
  const next = () => page.locator("button:has-text('Continue'):visible").click();
  await page.fill('input[name="clientName"]', "Maria Alvarez");
  await next();
  await page.fill('input[name="name"]', "Kitchen refresh");
  await next();
  await page.click('button[role="radio"]:has-text("Kitchen")');
  await page.click("text=Create job and build the quote");
  await page.waitForURL(/projects\/.+\/quote/);
  const id = page.url().split("/projects/")[1].split("/")[0];
  const job = `${base}/app/projects/${id}`;
  const prices = page.locator('input[aria-label="Unit price"]');
  await prices.first().waitFor();
  for (let i = 0; i < (await prices.count()); i++) await prices.nth(i).fill("400");
  await page.waitForSelector("text=Draft saved");

  // The number
  await page.goto(`${base}/app/settings/company`);
  await page.fill("input[name=taxNumber]", "12345");
  await page.click("form button[type=submit]:visible");
  await see(page, "9 digits");
  await page.fill("input[name=taxNumber]", "123456789rt0001");
  await save();
  await page.reload();
  if ((await page.inputValue("input[name=taxNumber]")) !== "123456789 RT0001") throw new Error("the number wasn't tidied and kept");
  must(await words(page, `${job}/print/quote`), /GST\/HST 123456789 RT0001.*Tax \(13%\)/, "taxed quote");
  step("GST/HST number checked, saved and printed on a taxed quote");

  // Sent with tax, then switched off with the editor still open in another tab
  await page.goto(`${job}/quote`);
  await page.click("button:has-text('Send to Maria')");
  await page.waitForURL(new RegExp(`projects/${id}$`));
  const token = (await page.evaluate(async (u) => (await fetch(u)).text(), job)).match(/\/p\/([A-Za-z0-9_-]{20,})/)[1];
  const link = `${base}/p/${token}`;
  must(await words(cp, link), /\+ \$[\d,.]+ tax/, "client link before");
  const stale = await ctx.newPage();
  stale.setDefaultTimeout(12000);
  await stale.goto(`${job}/quote`);
  await stale.locator("[aria-label='Tax rate percent']").waitFor();
  await setTax(false);
  const company = await words(page, `${base}/app/settings/company`);
  must(company, /Tax is turned off/, "company settings");
  if (await page.locator("input[name=taxNumber]").count()) throw new Error("the tax fields are still in Company settings");
  await save(); // must not wipe the hidden number or rate

  await stale.locator('input[aria-label="Unit price"]').first().fill("500");
  await stale.waitForSelector("text=Draft saved");
  await stale.close();
  const visit = [["overview", job], ["quote tab", `${job}?tab=quote`], ["money tab", `${job}?tab=money`], ["changes tab", `${job}?tab=changes`], ["quote editor", `${job}/quote`], ["quote paper", `${job}/print/quote`], ["dashboard", `${base}/app`], ["quotes", `${base}/app/quotes`]];
  for (const [what, url] of visit) mustNot(await words(page, url), TAX, what);
  mustNot(await words(cp, link), TAX, "client link");
  const paper = await words(cp, `${link}/print/quote`);
  mustNot(paper, TAX, "client's quote paper");
  step("tax off: gone from the job, quote, papers, dashboard and client link, even with an old editor open");

  // Payments add up to the price without tax
  await setTax(true);
  await setTax(false);
  const sums = await (async () => {
    await cp.goto(`${link}/print/quote`);
    const n = (s) => Math.round(Number(s.replace(/[^\d.]/g, "")) * 100);
    const parts = await cp.locator(".paper__schedule div span:last-child").allInnerTexts();
    return [parts.reduce((a, s) => a + n(s), 0), n(await cp.locator(".paper__sums [data-big] b").innerText())];
  })();
  if (!sums[1] || sums[0] !== sums[1]) throw new Error(`payments add up to ${sums[0]}, quote is ${sums[1]}`);
  step("payment schedule follows the price without tax");

  // An approved price never moves
  await cp.goto(link);
  await cp.click("button:has-text('Approve quote')");
  await cp.click(".dialog--confirm[data-open] button:has-text('Approve quote')");
  await see(cp, "Your total");
  await setTax(true);
  mustNot(await words(page, `${job}/print/quote`), TAX, "approved quote after turning tax on");
  await page.goto(`${base}/app/settings/company`);
  if ((await page.inputValue("input[name=taxNumber]")) !== "123456789 RT0001" || (await page.inputValue("input[name=taxRate]")) !== "13") throw new Error("the number or rate was lost while tax was off");
  mustNot(await words(page, `${job}?tab=money`), /with tax|tax included/i, "money tab of an untaxed job");
  step("tax back on: number and rate kept, approved price unchanged");

  // Client decisions off
  await page.goto(`${job}?tab=changes`);
  await page.click("button:has-text('Ask the client'):visible");
  await page.fill(".dialog[data-open] input[name=title]", "Grout colour for the splash");
  await page.fill(".dialog[data-open] input[name=options]", "White, Grey");
  await page.click(".dialog[data-open] button[type=submit]");
  await page.locator(".history__row", { hasText: "Grout colour" }).waitFor();
  must(await words(page, `${base}/app`), /Grout colour/, "dashboard with a question open");
  await page.goto(`${base}/app/settings/preferences`);
  await flip("decisions", false);
  await save();
  for (const [what, url] of [["dashboard", `${base}/app`], ["job", job], ["schedule", `${base}/app/schedule`]]) mustNot(await words(page, url), /Grout colour/, what);
  mustNot(await words(cp, link), /Grout colour/, "client link");
  step("client decisions off: open questions leave the dashboard, job, schedule and client link");
} catch (e) {
  console.log("FAILED:", e.message);
  await page.screenshot({ path: "/tmp/e2e-tax-fail.png" });
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `errors:\n${errors.join("\n")}` : "no runtime errors");
  await ctx.close();
  await phone.close();
  process.exit();
}
