// The tables people work in: clients, quotes and schedule. Adding, editing in place, sorting, filtering, selecting.
// Runs beside the other two on its own account. Usage: SITE_URL=http://localhost:3100 node scripts/e2e-tables.mjs
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const email = `tables+${Date.now()}@pace-test.dev`;
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await ctx.newPage();
ctx.setDefaultTimeout(15000);
const errors = [];
for (const p of [page]) {
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 200)}`));
}
const step = (s) => console.log(`✓ ${s}`);
const see = (p, text) => p.getByText(text, { exact: false }).locator("visible=true").first().waitFor({ timeout: 12000 });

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
  await page.fill('input[name="address"]', "41 Linden Ave, Toronto");
  await next();
  await page.click('button[role="radio"]:has-text("Kitchen")');
  await page.click("text=Create job and build the quote");
  await page.waitForURL(/projects\/.+\/quote/);
  const id = page.url().split("/projects/")[1].split("/")[0];
  const grid = page.locator(".dgrid");
  const row = (text) => grid.locator("tbody tr", { hasText: text });
  const names = () => grid.locator("tbody .grid__name > span:first-child").allTextContents();
  const tool = (label, pick) => page.click(`.tool:has-text('${label}')`).then(() => page.locator(".tool-menu[data-open] .menu__item", { hasText: pick }).first().click()).then(() => page.keyboard.press("Escape"));
  // Saved view settings arrive just after the page does, so give the list a moment to settle.
  const lists = async (want, what) => { for (let i = 0; i < 20 && JSON.stringify(await names()) !== JSON.stringify(want); i++) await page.waitForTimeout(100); same(await names(), want, what); };
  const same = (got, want, what) => { if (JSON.stringify(got) !== JSON.stringify(want)) throw new Error(`${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); };

  await page.goto(`${base}/app/clients`);
  await page.click(".grid__new");
  for (const n of ["Zoe Park", "Ben Osei"]) {
    await page.fill(".grid__add input", n);
    await page.keyboard.press("Enter");
    await row(n).waitFor();
  }
  await page.keyboard.press("Escape");
  await lists(["Ben Osei", "Maria Alvarez", "Zoe Park"], "A to Z");
  step("typed two clients straight into the table");

  await page.click("[aria-label^='Email for Zoe Park']");
  await page.fill(".dgrid .grid__input", "not an email");
  await page.keyboard.press("Enter");
  await see(page, "That email doesn't look right");
  await page.locator("[aria-label='Email for Zoe Park: empty. Edit']").waitFor();
  await page.click("[aria-label^='Email for Zoe Park']");
  await page.fill(".dgrid .grid__input", "zoe@example.com");
  await page.keyboard.press("Enter");
  await see(page, "Client saved");
  await page.click("[aria-label^='Phone for Zoe Park']");
  await page.fill(".dgrid .grid__input", "416 555 0100");
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  await page.reload();
  await row("zoe@example.com").waitFor();
  if (await row("416 555 0100").count()) throw new Error("Escape saved the cell");
  step("edited a cell in place; a bad email is refused and Escape keeps the old value");

  await page.click(".grid__th:has-text('Client') >> nth=0");
  await lists(["Zoe Park", "Maria Alvarez", "Ben Osei"], "Z to A");
  await tool("Filter", "No job");
  await lists(["Zoe Park", "Ben Osei"], "filtered");
  await tool("Fields", "Phone");
  await page.reload();
  await lists(["Zoe Park", "Ben Osei"], "after reload");
  if (await page.locator(".grid__th:has-text('Phone')").count()) throw new Error("hidden column came back");
  await page.fill(".work__search input", "maria");
  await see(page, "Nothing matches.");
  await page.click("button:has-text('Clear search and filters')");
  await lists(["Zoe Park", "Maria Alvarez", "Ben Osei"], "cleared");
  step("sort, filter and columns work and are remembered; search clears");

  await page.click("[aria-label^='Status for Maria Alvarez']");
  await page.click(".ctx-menu[data-open] >> text=In progress");
  await page.locator("[aria-label='Status for Maria Alvarez: In progress']").waitFor();
  await page.click("[aria-label^='Status for Zoe Park']");
  await page.locator(".ctx-menu[data-open] >> text=Start a job for them").waitFor();
  await page.keyboard.press("Escape");
  step("a client's job status changes from the table");

  await page.locator("[aria-label='Select Zoe Park']").click();
  await page.locator("[aria-label='Select Ben Osei']").click();
  await page.click(".sel-bar[data-open] button:has-text('Remove 2 clients')");
  await page.click(".dialog--confirm[data-open] button:has-text('Remove')");
  await row("Zoe Park").waitFor({ state: "detached" });
  await lists(["Maria Alvarez"], "after removing");
  await page.click(".grid__name");
  await page.waitForURL(/clients\/[0-9a-f-]{36}/);
  step("ticked two, removed them, opened the third");

  await page.goto(`${base}/app/quotes`);
  await page.locator(".grid__group", { hasText: "Draft" }).waitFor();
  const mark = async (what, confirm) => {
    await page.click("[aria-label^='Status for'], .grid__pick");
    await page.locator(".ctx-menu[data-open] .menu__item", { hasText: what }).click();
    if (confirm) await page.click(`.dialog--confirm[data-open] button:has-text('${confirm}')`);
  };
  await mark("Approved", "Mark approved");
  await see(page, "Add at least one priced line before sending.");
  await page.click(".grid__name");
  await page.waitForURL(new RegExp(`${id}/quote`));
  await page.locator('input[aria-label="Unit price"]').first().fill("900");
  await page.waitForSelector("text=Draft saved");
  await page.goto(`${base}/app/quotes`);
  await mark("Sent", "Send quote");
  await page.locator("[aria-label$=': Not opened']").waitFor();
  await mark("Approved", "Mark approved");
  await page.locator("[aria-label$=': Approved']").waitFor();
  await mark("Draft", "Back to draft");
  await page.locator("[aria-label$=': Draft']").waitFor();
  step("quotes open the editor, and go draft, sent, approved and back from the table");

  await page.goto(`${base}/app/schedule`);
  await page.locator(".sb").waitFor();
  await page.click(".work__views button:has-text('Table')");
  await page.click(".grid__new");
  for (const n of ["Demolition", "Framing"]) {
    await page.fill(".grid__add input", n);
    await page.keyboard.press("Enter");
    await page.locator(`[aria-label='Phase for ${n}: ${n}. Edit']`).waitFor();
  }
  await page.keyboard.press("Escape");
  await page.click("[aria-label^='Status for Framing']");
  await page.click(".ctx-menu[data-open] >> text=In progress");
  await page.locator("[aria-label='Status for Framing: In progress']").waitFor();
  await page.click("[aria-label^='Phase for Framing']");
  await page.fill(".dgrid .grid__input", "Framing and beams");
  await page.keyboard.press("Enter");
  await page.reload();
  await page.locator("[aria-label='Status for Framing and beams: In progress']").waitFor();
  await page.click(".work__views button:has-text('Timeline')");
  await page.locator(".sb__name", { hasText: "Framing and beams" }).waitFor();
  step("phases added, renamed and started in the table, then seen on the timeline");

  await page.goto(`${base}/app/settings/preferences`);
  await page.click(".segmented button:has-text('Dark')");
  await page.reload();
  if (!(await page.evaluate(() => document.documentElement.classList.contains("dark")))) throw new Error("dark mode wasn't remembered");
  await page.click(".segmented button:has-text('Light')");
  await page.goto(`${base}/app/settings/billing`);
  await see(page, "AI usage");
  await see(page, "1 of 3 used");
  step("theme lives in preferences; billing and usage opens");
} catch (e) {
  console.log("FAILED:", e.message);
  await page.screenshot({ path: "/tmp/e2e-tables-fail.png" });
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `errors:\n${errors.join("\n")}` : "no runtime errors");
  await ctx.close();
  process.exit();
}
