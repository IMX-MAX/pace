import { chromium } from "playwright-core";
const base = process.env.SITE_URL ?? "http://localhost:3100";
const b = await chromium.connectOverCDP("http://localhost:29229");
for (const [w, h, tag] of [[1440, 900, "desktop"], [390, 844, "phone"]]) for (const theme of ["light", "dark"]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme });
  const p = await ctx.newPage();
  for (const r of ["sign-in", "sign-up"]) {
    await p.goto(`${base}/${r}`);
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; document.documentElement.classList.toggle("dark", t === "dark"); }, theme);
    await p.waitForTimeout(900);
    await p.screenshot({ path: `shots/auth-${r}-${tag}-${theme}.png` });
  }
  await ctx.close();
}
