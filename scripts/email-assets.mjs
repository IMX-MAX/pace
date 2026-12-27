// Draws every email banner in emails/art/banners.ts to emails/assets/*.png at twice the size.
// Usage: bun run loops:assets [name ...]   (set CHROMIUM=/path/to/chrome if it isn't found)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildSync } from "esbuild";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "emails/assets");
const SCREENS = path.join(ROOT, "emails/art/screens");

const executablePath = [process.env.CHROMIUM, "/usr/bin/google-chrome", "/usr/bin/chromium", "/opt/pw-browsers/chromium"].find((p) => p && fs.existsSync(p));
const code = buildSync({ entryPoints: [path.join(ROOT, "emails/art/draw.ts")], bundle: true, write: false, format: "iife", tsconfig: path.join(ROOT, "tsconfig.json") }).outputFiles[0].text;
const shots = Object.fromEntries(fs.readdirSync(SCREENS).map((f) => [path.parse(f).name, `data:image/png;base64,${fs.readFileSync(path.join(SCREENS, f)).toString("base64")}`]));

const browser = await chromium.launch({ executablePath });
try {
  const page = await browser.newPage();
  await page.evaluate((s) => void (window.SHOTS = s), shots);
  await page.evaluate(code);
  const wanted = process.argv.slice(2);
  const names = (await page.evaluate(() => window.NAMES)).filter((n) => !wanted.length || wanted.includes(n));
  fs.mkdirSync(OUT, { recursive: true });
  let total = 0;
  await Promise.all(
    names.map(async (name) => {
      const png = Buffer.from((await page.evaluate((n) => window.draw(n), name)).split(",")[1], "base64");
      const small = await sharp(png).png({ palette: true, quality: 92, compressionLevel: 9, dither: 0 }).toBuffer();
      fs.writeFileSync(path.join(OUT, `${name}.png`), small);
      total += small.length;
    }),
  );
  console.log(`${names.length} banners, ${Math.round(total / 1024)} KB`);
} finally {
  await browser.close();
}
