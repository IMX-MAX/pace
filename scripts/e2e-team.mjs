// Ready-made schedules, drawing on photos, tagging teammates and product choices against a running `next start`.
// Usage: SITE_URL=http://localhost:3100 ACCT="email projectId token" PHOTO=site.jpg [SHOP=https://a.store] node scripts/e2e-team.mjs
// The job's quote has to be approved, because choices only open then. SHOP needs /hood (redirects to a product) and /inside (redirects somewhere private).
import { chromium } from "playwright-core";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const [email, projectId, token] = process.env.ACCT.split(" ");
const { PHOTO, SHOP, OUT } = process.env;
const stamp = Date.now();
const browser = await chromium.connectOverCDP("http://localhost:29229");
const errors = [];
const step = (s) => console.log(`✓ ${s}`);
const fail = (s) => { throw new Error(s); };
const contexts = [];
const open = async (viewport) => {
  const context = await browser.newContext({ viewport });
  contexts.push(context);
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message.slice(0, 200)));
  return page;
};
const see = (p, t) => p.getByText(t, { exact: false }).locator("visible=true").first().waitFor();
const snap = async (p, name) => OUT && (await p.waitForTimeout(450), await p.screenshot({ path: `${OUT}/${name}.png` }));
const page = await open({ width: 1440, height: 900 });
const mate = await open({ width: 390, height: 844 });
const client = await open({ width: 390, height: 844 });
const job = (tab) => `${base}/app/projects/${projectId}?tab=${tab}`;
const clientSees = async (t) => (await client.goto(`${base}/p/${token}`), await client.waitForLoadState("networkidle"), (await client.content()).includes(t));

try {
  await page.goto(`${base}/sign-in`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', "pace-qa-password-1");
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/app/);

  // A teammate with a name of its own, so the test can run twice
  const first = `Sam${stamp % 100000}`;
  await page.goto(`${base}/app/settings/team`);
  await page.fill('input[type="email"]', `sam+${stamp}@pace-test.dev`);
  await page.evaluate(() => { navigator.clipboard.writeText = async (t) => void (window.copied = t); });
  await page.click(".team-invite button[type=submit]");
  const link = await page.waitForFunction(() => window.copied).then((h) => h.jsonValue());
  await mate.goto(link);
  await mate.getByRole("button", { name: /create|sign up/i }).or(mate.getByRole("link", { name: /create|sign up/i })).first().click();
  await mate.waitForURL(/sign-up/);
  await mate.fill('input[name="name"]', `${first} Lee`);
  await mate.fill('input[name="email"]', `sam+${stamp}@pace-test.dev`);
  await mate.fill('input[name="password"]', "pace-qa-password-1");
  await mate.click('button[type="submit"]');
  await mate.waitForURL((u) => !u.pathname.startsWith("/sign-up"));
  const join = mate.getByRole("button", { name: /join/i });
  if (await join.waitFor({ timeout: 5000 }).then(() => true, () => false)) await join.click();
  await mate.waitForURL(/\/app$/);
  step("a teammate joins");

  // Schedule
  await page.goto(job("schedule"));
  await page.getByRole("button", { name: "Plan it" }).click();
  await page.getByRole("radio", { name: /Kitchen/ }).first().click();
  await snap(page, "ready");
  await page.getByRole("button", { name: "Fill it in" }).click();
  await see(page, "14 phases added");
  await see(page, "Backsplash");
  // Drag up past a couple of lines, then delete what's selected
  await page.locator(".sb__label--phase").nth(4).scrollIntoViewIfNeeded();
  const line = (i) => page.locator(".sb__label--phase").nth(i).boundingBox();
  const [low, high] = [await line(4), await line(2)];
  await page.mouse.move(low.x + 60, low.y + 20);
  await page.mouse.down();
  await page.mouse.move(high.x + 60, high.y + 20, { steps: 6 });
  await page.mouse.up();
  await see(page, "3 phases selected");
  const had = await page.locator(".sb__label--phase").count();
  await page.keyboard.press("Delete");
  await page.locator(".dialog--confirm").getByRole("button", { name: "Delete" }).click();
  await see(page, "3 phases deleted");
  await page.waitForFunction((n) => document.querySelectorAll(".sb__label--phase").length === n, had - 3).catch(() => fail(`deleting 3 of ${had} didn't leave ${had - 3}`));
  await page.getByRole("button", { name: "Save for next time" }).click();
  await page.locator('.dialog[data-open] input[name="name"]').fill(`My kitchen ${stamp}`);
  await page.getByRole("button", { name: "Save schedule" }).click();
  await see(page, "under Plan it");
  await page.getByRole("button", { name: "Plan it" }).click();
  await page.getByRole("radio", { name: new RegExp(`My kitchen ${stamp}`) }).waitFor();
  await snap(page, "ready-mine");
  await page.getByRole("button", { name: `Delete My kitchen ${stamp}` }).click();
  await page.locator(".dialog--confirm").getByRole("button", { name: "Delete" }).click();
  await page.getByRole("radio", { name: new RegExp(`My kitchen ${stamp}`) }).waitFor({ state: "detached" });
  step("a ready-made schedule fills in, saves and deletes");

  // Drawing: circle, arrow, pen, note
  await page.goto(job("photos"));
  await page.waitForLoadState("networkidle");
  const tiles = await page.locator(".ptile").count();
  await page.locator('.pdrop-wrap input[accept="image/jpeg,image/png,image/webp"]').setInputFiles(PHOTO);
  await see(page, "Photo posted");
  // The newest is first, once it's in the grid
  await page.waitForFunction((n) => document.querySelectorAll(".ptile").length > n, tiles);
  await page.locator(".ptile").first().click();
  await page.getByRole("button", { name: "Draw on this photo" }).click();
  const photo = page.locator(".marker__photo");
  await photo.waitFor();
  await page.waitForTimeout(400);
  const r = await photo.boundingBox();
  const at = (x, y) => [r.x + r.width * x, r.y + r.height * y];
  const drag = async (a, b, bend) => {
    await page.mouse.move(...at(...a));
    await page.mouse.down();
    if (bend) await page.mouse.move(...at(...bend), { steps: 8 });
    await page.mouse.move(...at(...b), { steps: 8 });
    await page.mouse.up();
  };
  await drag([0.5, 0.42], [0.64, 0.62]);
  await page.getByRole("radio", { name: "Arrow" }).click();
  await page.getByRole("radio", { name: "Yellow" }).click();
  await drag([0.3, 0.8], [0.49, 0.6]);
  await page.getByRole("radio", { name: "Draw", exact: true }).click();
  await drag([0.1, 0.9], [0.3, 0.92], [0.2, 0.85]);
  await page.getByRole("radio", { name: "Note" }).click();
  await page.mouse.click(...at(0.66, 0.36));
  await page.locator(".marker__note").fill(`Move this outlet left ${stamp}`);
  await page.keyboard.press("Enter");
  if ((await page.locator(".marker .marks > *").count()) !== 4) fail(`expected 4 marks, got ${await page.locator(".marker .marks > *").count()}`);
  await page.getByRole("button", { name: "Undo" }).click();
  if ((await page.locator(".marker .marks > *").count()) !== 3) fail("undo did nothing");
  await page.mouse.click(...at(0.66, 0.36));
  await page.locator(".marker__note").fill(`Move this outlet left ${stamp}`);
  await page.keyboard.press("Enter");
  await snap(page, "draw");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await see(page, "Only your team sees it");
  await page.locator(".lightbox .marks").waitFor();
  if (await clientSees(`Move this outlet left ${stamp}`)) fail("a private drawing reached the client page");
  const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download with the drawing" }).click()]);
  if (OUT) await file.saveAs(`${OUT}/marked.jpg`);
  await page.getByRole("button", { name: "Edit the drawing" }).click();
  await page.locator(".marker__share input").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await see(page, "Your client sees it too");
  if (!(await clientSees(`Move this outlet left ${stamp}`))) fail("a shared drawing didn't reach the client page");
  step("drawings save, undo, download, and reach the client only when shared");

  // Tags on a photo, a to-do and a log
  await page.getByRole("button", { name: "Team notes" }).click();
  const box = page.locator(".lightbox__aside .tagbox__text");
  await box.pressSequentially(`Can you look at this @${first.slice(0, 4).toLowerCase()}`);
  await page.locator(".tagbox__people [role=option]", { hasText: first }).click();
  await box.pressSequentially(`secret-photo-${stamp}`);
  await snap(page, "tag");
  await page.keyboard.press("Enter");
  await see(page.locator(".lightbox__aside li"), `secret-photo-${stamp}`);
  await snap(page, "photo-notes");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.locator(".lightbox").waitFor({ state: "detached" });
  await page.goto(job("overview"));
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Add a to-do" }).click();
  await page.getByLabel("New to-do").fill(`Order hood ${stamp}`);
  await page.keyboard.press("Enter");
  const row = page.locator(".tick", { hasText: `Order hood ${stamp}` });
  await row.hover();
  await row.getByRole("button", { name: /Note to your team about/ }).click();
  await row.locator(".tagbox__text").fill(`@${first} secret-todo-${stamp}`);
  await page.keyboard.press("Enter");
  await see(row.locator(".said li"), `secret-todo-${stamp}`);
  await page.goto(`${base}/app/projects/${projectId}/log/new`);
  await page.fill('textarea[name="work"]', `Hung the uppers ${stamp}`);
  await page.locator('input[name="shared"]').check();
  await page.fill('textarea[name="tell"]', `@${first} secret-log-${stamp}`);
  await snap(page, "log-new");
  await page.getByRole("button", { name: "Save log" }).click();
  await page.waitForURL(/tab=log/);
  await see(page, `secret-log-${stamp}`);
  await snap(page, "log");

  // The teammate gets three alerts, the author none, and each opens what it's about
  await mate.goto(`${base}/app`);
  for (const [about, words] of [["a photo", "photo"], [`Order hood ${stamp}`, "todo"], ["log ·", "log"]]) {
    await mate.locator(".bell__btn").locator("visible=true").click();
    await mate.locator(".bell__menu[data-open] .bell__item", { hasText: about }).first().click();
    await see(mate, `secret-${words}-${stamp}`);
    await mate.waitForTimeout(500);
    await snap(mate, `mate-${words}`);
    await mate.goto(`${base}/app`);
  }
  await page.locator(".bell__btn").locator("visible=true").first().click();
  if (await page.locator(".bell__menu[data-open] .bell__item", { hasText: "tagged you" }).count()) fail("the person who wrote it got the alert too");
  await page.keyboard.press("Escape");
  if (!(await clientSees(`Hung the uppers ${stamp}`))) fail("the shared log isn't on the client page");
  for (const w of ["photo", "todo", "log"]) if ((await client.content()).includes(`secret-${w}-${stamp}`)) fail(`a team note on a ${w} reached the client page`);
  step("tags alert the right person, open the right thing, and never reach the client");

  // Product choices
  await page.goto(job("changes"));
  await page.getByRole("button", { name: "New selection" }).click();
  const dialog = page.locator(".dialog[data-open]");
  await dialog.locator('input[name="title"]').fill(`Range hood ${stamp}`);
  await dialog.locator('input[name="allowance"]').fill("600");
  const opts = dialog.locator(".opt");
  const paste = (i, text) => opts.nth(i).locator('input[name="optionUrl"]').evaluate((el, t) => {
    const data = new DataTransfer();
    data.setData("text", t);
    el.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
  if (SHOP) {
    await paste(0, "https://169.254.169.254/latest/meta-data");
    await opts.nth(0).getByText("doesn't look like a store link").waitFor();
    await paste(0, `${SHOP}/inside`);
    await opts.nth(0).getByText("wouldn't let us read").waitFor();
    await paste(0, `${SHOP}/hood`);
    await opts.nth(0).getByText("Filled in from").waitFor();
    if ((await opts.nth(0).locator('input[name="optionPrice"]').inputValue()) !== "649") fail("wrong price from the page");
  } else {
    await opts.nth(0).locator('input[name="optionName"]').fill("Stainless hood");
    await opts.nth(0).locator('input[name="optionPrice"]').fill("649");
  }
  await opts.nth(1).locator('input[name="optionName"]').fill("Built-in insert");
  await opts.nth(1).locator('input[name="optionPrice"]').fill("600");
  await opts.nth(1).locator('input[type="file"]').setInputFiles(PHOTO);
  await opts.nth(1).locator("img").waitFor();
  await snap(page, "options");
  await dialog.getByRole("button", { name: /^Send to/ }).click();
  await see(page, `Range hood ${stamp}`);
  await snap(page, "selections");
  await client.goto(`${base}/p/${token}`);
  const cards = client.locator(".change", { hasText: `Range hood ${stamp}` });
  await cards.scrollIntoViewIfNeeded();
  await client.waitForFunction(() => [...document.querySelectorAll(".picks__pic img")].every((i) => i.complete && i.naturalWidth));
  await snap(client, "picks");
  const src = await cards.locator(".picks__pic img").first().getAttribute("src");
  const codes = await client.evaluate(async (s) => Promise.all([s, s.split("?")[0], `${s}x`].map(async (u) => (await fetch(u)).status)), src);
  if (codes.join() !== "200,404,404") fail(`choice pictures answered ${codes}`);
  await cards.locator(".picks__opt").nth(1).click();
  await client.getByRole("button", { name: "Pick this" }).click();
  await see(client, "Your total stays the same");
  step("choices carry pictures and links, and private addresses are refused");

  if (errors.length) fail(`page errors: ${errors.join(" | ")}`);
  console.log("ALL GOOD");
} catch (e) {
  console.error("✗", e.message);
  if (OUT) await Promise.all([page.screenshot({ path: `${OUT}/fail.png` }), mate.screenshot({ path: `${OUT}/fail-mate.png` })]).catch(() => {});
  process.exitCode = 1;
}
await Promise.all(contexts.map((c) => c.close()));
process.exit();
