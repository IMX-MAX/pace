// The running of a job, end to end: progress invoices, budget, selections, daily log, to-dos and files,
// and that nothing private reaches the client link. Runs beside e2e.mjs on its own account.
// Usage: SITE_URL=http://localhost:3100 node scripts/e2e-job.mjs
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const email = `job+${Date.now()}@pace-test.dev`;
const browser = await chromium.connectOverCDP("http://localhost:29229");
const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await ctx.newPage();
const cp = await phone.newPage();
ctx.setDefaultTimeout(15000);
phone.setDefaultTimeout(15000);
const errors = [];
for (const p of [page, cp]) {
  p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  p.on("response", (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  p.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text().slice(0, 200)}`));
}
const step = (s) => console.log(`✓ ${s}`);
const see = (p, text) => p.getByText(text, { exact: false }).locator("visible=true").first().waitFor({ timeout: 12000 });
const dlg = ".dialog[data-open]";
const submit = () => page.click(`${dlg} button[type=submit]`);
const closed = () => page.locator(dlg).waitFor({ state: "detached", timeout: 12000 }).catch(() => page.locator(dlg).waitFor({ state: "hidden" }));
const agree = async (p, name) => p.click(`.dialog--confirm[data-open] button:has-text('${name}')`);
const cents = (s) => Math.round(Number(s.replace(/[^\d.-]/g, "")) * 100);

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
  const job = `${base}/app/projects/${id}`;
  const prices = page.locator('input[aria-label="Unit price"]');
  await prices.first().waitFor();
  for (let i = 0; i < (await prices.count()); i++) await prices.nth(i).fill(String(400 + i * 250));
  await page.waitForSelector("text=Draft saved");
  await page.click(".talk-offer button:has-text('Start')");
  await page.fill(".side-panel textarea", "Six pot lights at 150 each, haul away for 1,800");
  await page.click("button:has-text('Write the lines')");
  await page.locator(".talk-row").nth(1).waitFor();
  const drafted = await page.locator(".talk-row input").evaluateAll((i) => i.map((x) => x.value).join("|"));
  if (drafted !== "Pot lights|6||150|Haul away|1||1800") throw new Error(`talked lines came out as ${drafted}`);
  await page.locator(".talk-row [aria-label='Unit price']").first().fill("175");
  await page.click("button:has-text('Add 2 lines')");
  await page.waitForTimeout(300);
  await page.waitForSelector("text=Draft saved");
  step("talked lines checked, repriced and added to the quote");
  await page.click("button:has-text('Send to Maria')");
  await page.waitForURL(new RegExp(`projects/${id}$`));
  const token = (await page.evaluate(async (u) => (await fetch(u)).text(), job)).match(/\/p\/([A-Za-z0-9_-]{20,})/)[1];
  const link = `${base}/p/${token}`;
  await cp.goto(link);
  await cp.click("button:has-text('Approve quote')");
  await agree(cp, "Approve quote");
  await see(cp, "Your total");
  step("job set up, quote approved");

  await page.goto(`${job}?tab=money`);
  await page.locator("button:has-text('Bill this'):visible").first().click();
  await agree(page, "Send invoice");
  await page.locator(".invs__row[data-state=sent]").waitFor();
  const billed = await page.locator(".invs__row[data-state=sent] .invs__amount").innerText();
  await cp.reload();
  await see(cp, "INV-1001");
  await see(cp, billed);
  await page.locator(".invs__row[data-state=sent] button:has-text('Mark paid')").click();
  await page.locator(".invs__row[data-state=paid]").waitFor();
  const paidFact = await page.locator(".facts__cell:has-text('Paid') .facts__value").innerText();
  if (cents(paidFact) !== cents(billed)) throw new Error(`paid ${paidFact}, billed ${billed}`);
  step(`deposit billed and paid (${billed})`);

  await page.click("button:has-text('Bill an amount')");
  await page.fill(`${dlg} input[name=label]`, "Cabinets delivered");
  await page.fill(`${dlg} input[name=amount]`, "9999999");
  await submit();
  await page.locator(`${dlg} [role=alert]`).first().waitFor();
  await page.fill(`${dlg} input[name=amount]`, "250");
  await submit();
  await page.locator(".invs__row[data-state=sent]", { hasText: "Cabinets delivered" }).waitFor();
  step("custom invoice sent, and too much is refused");

  await page.click("button:has-text('Set a budget')");
  await page.locator(`${dlg} input[name^=budget-]`).first().fill("5000");
  await submit();
  await page.locator(".budget__row", { hasText: "$5,000" }).first().waitFor();
  await page.locator("button:has-text('Add cost')").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await page.click("button:has-text('Add cost')");
  await page.click("text=Enter manually");
  await page.fill('.side-panel label:has-text("Vendor") input', "SecretSupplierQA");
  await page.fill('.side-panel input[placeholder="2×4 stud, 8 ft"]', "Cabinets");
  await page.fill('.side-panel input[placeholder="0.00"]', "6200");
  await page.click(".side-panel button:has-text('Save receipt')");
  await see(page, "SecretSupplierQA");
  await page.locator('[role=combobox][aria-label="Section this was spent on"]:visible').first().click();
  await page.locator(".select__menu[data-open] [role=option]").nth(1).click();
  await see(page, "$1,200 over");
  step("cost assigned to a section shows it over budget");

  await page.goto(`${job}?tab=changes`);
  await page.click("button:has-text('New selection')");
  await page.fill(`${dlg} input[name=title]`, "Backsplash tile");
  await page.fill(`${dlg} input[name=allowance]`, "1200");
  for (const [i, n, c] of [[0, "White subway", "1200"], [1, "Handmade zellige", "1850"]]) {
    await page.locator(`${dlg} input[name=optionName]`).nth(i).fill(n);
    await page.locator(`${dlg} input[name=optionPrice]`).nth(i).fill(c);
  }
  await submit();
  await page.locator(".selrow", { hasText: "Backsplash tile" }).waitFor();
  await cp.reload();
  await cp.click(".picks__opt:has-text('Handmade zellige')");
  await agree(cp, "Pick this");
  await cp.locator("button:has-text('Approve')").first().waitFor();
  const before = await page.locator(".facts__value").first().innerText();
  await cp.locator("button:has-text('Approve')").first().click();
  await see(cp, "Approved. Your total is now");
  await page.goto(`${job}?tab=changes`);
  const after = await page.locator(".facts__value").first().innerText();
  if (cents(after) - cents(before) !== 65000) throw new Error(`total went ${before} to ${after}`);
  step(`selection over allowance became a change: ${before} to ${after}`);

  await page.goto(job);
  for (const [open, box, text] of [["Add a to-do", "New to-do", "SecretTodoQA order hoo"], ["Add an item", "New punch list item", "SecretPunchQA paint"]]) {
    await page.click(`.ticks__add:has-text("${open}")`);
    await page.fill(`input[aria-label="${box}"]`, text);
    await page.press(`input[aria-label="${box}"]`, "Enter");
    await page.locator(".tick", { hasText: text }).waitFor();
  }
  await page.click('.tick__open:has-text("SecretTodoQA")');
  await page.fill('input[aria-label="Edit item"]', "SecretTodoQA order hood");
  await page.press('input[aria-label="Edit item"]', "Enter");
  await page.waitForTimeout(700);
  await page.click('.tick__box[aria-label="SecretTodoQA order hood"]');
  await page.waitForTimeout(700);
  await page.reload();
  await see(page, "1 done");
  await page.locator(".tick", { hasText: "SecretPunchQA" }).waitFor();
  step("to-do renamed, ticked and kept, punch list item added");

  for (const [text, share] of [["SecretLogQA crew argued", false], ["Set the lowers and levelled them", true]]) {
    await page.goto(`${job}?tab=log`);
    await page.locator("a:has-text('Log a day'):visible").first().click();
    await page.waitForURL(/\/log\/new/);
    await page.fill("textarea[name=work]", text);
    await page.click(".daylog__sky button:has-text('Rain')");
    if (share) await page.locator("input[name=shared]").check();
    await page.click("button:has-text('Save log')");
    await page.waitForURL(/tab=log/);
    await see(page, text);
  }
  step("two days logged, one shared");

  // Quick add, from a page that isn't the job. It should already know which job.
  await page.goto(`${base}/app/clients`);
  await page.click("button:has-text('Add to a job')");
  await page.click(".qadd__tile:has-text('To-do')");
  await page.fill(".qadd input[name=title]", "SecretQuickQA");
  await page.click(".qadd button[type=submit]");
  await see(page, "To-do added");
  await page.goto(job);
  await page.locator(".tick", { hasText: "SecretQuickQA" }).waitFor();
  await page.click(".asst-btn");
  await page.click("text=How can you help me?");
  await page.click(".prop button:has-text('Approve')");
  await see(page, "This was an example, so nothing changed.");
  await page.fill(".asst textarea", "What is late?");
  await page.press(".asst textarea", "Enter");
  await see(page, "isn't connected yet");
  await page.keyboard.press("Escape");
  step("quick add from another page, assistant preview answers honestly");

  await page.goto(`${job}?tab=files`);
  const pdf = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
  await page.locator(".qadd").waitFor({ state: "attached" });
  await page.waitForTimeout(500);
  await page.locator('.tabs-panel:not([hidden]) input[type=file]').setInputFiles([{ name: "Signed contract.pdf", mimeType: "application/pdf", buffer: pdf }, { name: "SecretFileQA.pdf", mimeType: "application/pdf", buffer: pdf }]);
  await page.locator(".files li", { hasText: "SecretFileQA" }).waitFor();
  await page.locator(".files li", { hasText: "Signed contract" }).locator("button:has-text('Share')").click();
  await page.locator(".files li", { hasText: "Signed contract" }).getByText("Client can see").waitFor();
  const urls = await page.locator(".files a").evaluateAll((as) => as.map((a) => [a.textContent, a.href]));
  const get = async (t) => (await fetch(`${urls.find(([n]) => n.includes(t))[1]}?t=${token}`)).status;
  const [open, shut] = await Promise.all([get("Signed"), get("SecretFileQA")]);
  if (open !== 200 || shut !== 404) throw new Error(`shared file ${open}, private file ${shut}`);
  step("files: the shared one opens on the client link, the private one is a 404");

  await cp.goto(link);
  await see(cp, "Set the lowers and levelled them");
  await see(cp, "Signed contract.pdf");
  const html = await (await fetch(link)).text();
  const leaks = ["SecretSupplierQA", "SecretTodoQA", "SecretPunchQA", "SecretLogQA", "SecretFileQA", "SecretQuickQA", "6200", "620000", "500000"].filter((s) => html.includes(s));
  if (leaks.length) throw new Error(`client link leaks ${leaks.join(", ")}`);
  if (await cp.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error("client link scrolls sideways");
  step("client link shows what's shared and nothing private");

  await page.goto(`${job}/bill`);
  await page.click("button:has-text('Draw up final bill')");
  await see(page, "still unpaid");
  await page.click("button:has-text('Send to Maria')");
  await agree(page, "Send bill");
  await see(page, "Sent");
  await page.goto(`${job}?tab=money`);
  await page.locator(".invs__row[data-state=rolled]").waitFor();
  step("final bill sent, the unpaid invoice moved onto it");
  console.log(JSON.stringify({ email, projectId: id, token }));
} catch (e) {
  console.log("FAILED:", e.message);
  await page.screenshot({ path: "/tmp/e2e-job-fail.png" });
  await cp.screenshot({ path: "/tmp/e2e-job-client.png" });
  process.exitCode = 1;
} finally {
  console.log(errors.length ? `errors:\n${errors.join("\n")}` : "no runtime errors");
  await ctx.close();
  await phone.close();
  process.exit();
}
