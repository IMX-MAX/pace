/** Waits until `fn` answers something truthy in the page. Playwright's own waitForFunction uses eval, which Pace's script policy blocks. */
export async function until(page, fn, arg, ms = 15000) {
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(100)) {
    const got = await page.evaluate(fn, arg);
    if (got) return got;
  }
  throw new Error(`Waited ${ms / 1000}s for ${fn}`);
}
