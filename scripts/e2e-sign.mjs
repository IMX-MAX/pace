/** Signs whatever the page is asking for, the way a client does: opens the box, draws a line, confirms. */
export async function sign(page, { name, typed = false, nth = 0 } = {}) {
  await page.locator("button:has-text('Sign and approve'):visible").nth(nth).click();
  const box = page.locator(".sign[data-open]");
  await box.waitFor();
  if (name) await box.locator("input[autocomplete=name]").fill(name);
  if (typed) await box.getByText("Type it instead").click();
  else {
    const pad = await box.locator(".pad svg").boundingBox();
    const at = (t) => [pad.x + pad.width * (0.12 + t * 0.7), pad.y + pad.height * (0.55 + Math.sin(t * 14) * 0.26 * (1 - t * 0.6))];
    await page.mouse.move(...at(0));
    await page.mouse.down();
    for (let i = 1; i <= 40; i++) await page.mouse.move(...at(i / 40));
    await page.mouse.up();
  }
  await box.locator("button[type=submit]").click();
  await box.waitFor({ state: "hidden", timeout: 15000 });
}
