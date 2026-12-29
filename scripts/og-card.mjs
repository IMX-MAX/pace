// Renders the link preview (Discord, Slack, iMessage, X) to opengraph-image.png in both halves of src/app.
// Usage: node scripts/og-card.mjs   (set CHROMIUM to a browser path if Playwright cannot find one)
import fs from "node:fs";
import { chromium } from "playwright-core";

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url));
const font = (n) => `url(data:font/woff2;base64,${read(`public/fonts/${n}.woff2`).toString("base64")})`;
const svg = (n) => `data:image/svg+xml;base64,${read(`public/brand/${n}.svg`).toString("base64")}`;
const word = read("src/components/landing/art/record-word.ts").toString().match(/"(M.*?)"/)[1];

const html = `<!doctype html><style>
@font-face { font-family: Pace; src: ${font("pace-sans-medium")}; }
@font-face { font-family: PaceMono; src: ${font("pace-mono-regular")}; }
* { margin: 0; box-sizing: border-box; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: #f2f2ef; color: #191918; font-family: Pace; }
.art { position: absolute; left: -90px; top: -104px; width: 1240px; opacity: 0.34; }
.fade { position: absolute; inset: 0; background: radial-gradient(70% 62% at 74% 82%, #f2f2efee 30%, #f2f2ef00); }
.logo { position: absolute; left: 44px; top: 40px; height: 62px; }
.tag { position: absolute; left: 44px; top: 122px; padding: 7px 14px; border-radius: 6px; background: #fcfcfa; box-shadow: inset 0 0 0 1px #d2d2cd; font: 18px/1.3 PaceMono; }
.mark { position: absolute; right: 44px; top: 44px; height: 54px; }
h1 { position: absolute; right: 44px; bottom: 44px; font-size: 138px; line-height: 1.04; letter-spacing: -0.05em; font-weight: 400; white-space: nowrap; }
h1 svg { display: inline-block; height: 0.86em; vertical-align: -0.12em; margin-left: 0.02em; }
</style>
<img class="art" src="${svg("residence")}"><div class="fade"></div>
<img class="logo" src="${svg("pace-signal")}">
<img class="mark" src="${svg("mark-ink")}">
<h1>Every job,<br>on <svg viewBox="0 0 131 33" shape-rendering="crispEdges"><defs><linearGradient id="g" x1="0" x2="131" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#191918"/><stop offset=".3" stop-color="#431f18"/><stop offset=".6" stop-color="#832819"/><stop offset="1" stop-color="#ff391a"/></linearGradient></defs><path d="${word}" fill="url(#g)"/></svg></h1>`;

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
const png = await page.screenshot({ type: "png" });
for (const half of ["(marketing)", "(inside)"]) fs.writeFileSync(new URL(`../src/app/${half}/opengraph-image.png`, import.meta.url), png);
await browser.close();
