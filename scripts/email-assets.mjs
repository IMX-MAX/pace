// Generates crisp @2x Pace ASCII artwork email banners and live app screenshots
// under emails/assets/ using Playwright + Chromium and sharp.
// Usage: bun run loops:assets   (or: SITE_URL=https://... CHROMIUM=/path/to/chrome node scripts/email-assets.mjs)

import { spawn } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "emails/assets");

const read = (rel) => fs.readFileSync(path.join(ROOT, rel));
const fontDataUri = (name) => `url(data:font/woff2;base64,${read(`public/fonts/${name}.woff2`).toString("base64")})`;
const svgDataUri = (name) => `data:image/svg+xml;base64,${read(`public/brand/${name}.svg`).toString("base64")}`;
const pngDataUri = (name) => `data:image/png;base64,${read(`public/brand/${name}.png`).toString("base64")}`;
const recordPathMatch = read("src/components/landing/art/record-word.ts").toString().match(/"(M[^"]+)"/);
if (!recordPathMatch) throw new Error("Could not extract recordWord SVG path from src/components/landing/art/record-word.ts");
const RECORD_WORD_PATH = recordPathMatch[1];

const FONT_CSS = `
@font-face { font-family: Pace; src: ${fontDataUri("pace-sans-medium")}; font-weight: 500; }
@font-face { font-family: PaceMono; src: ${fontDataUri("pace-mono-regular")}; font-weight: 400; }
`;

function resolveChromium() {
  const candidates = [
    process.env.CHROMIUM,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

async function optimizePng(buffer, outPath) {
  const optimized = await sharp(buffer).png({ compressionLevel: 9 }).toBuffer();
  fs.writeFileSync(outPath, optimized);
  return optimized.byteLength;
}

async function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      server.close(() => resolve(addr.port));
    });
    server.on("error", reject);
  });
}

async function waitForServer(url, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2_000) });
      if (res.ok) return;
    } catch {
      // keep polling until ready
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for local Pace server at ${url}`);
}

async function startLocalNextServer() {
  const port = await findFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const nextBin = path.join(ROOT, "node_modules/.bin/next");
  const child = spawn(nextBin, ["start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: ROOT,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, NODE_ENV: "production" },
  });
  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });
  child.on("exit", (code) => {
    if (code && code !== 0 && !stderr.includes("SIGTERM")) {
      stderr += `\nnext start exited with code ${code}`;
    }
  });
  try {
    await waitForServer(baseUrl, 30_000);
  } catch (err) {
    child.kill("SIGTERM");
    throw new Error(`${err.message}${stderr ? `\n${stderr.trim()}` : ""}`);
  }
  return {
    baseUrl,
    stop: async () => {
      if (child.exitCode !== null) return;
      child.kill("SIGTERM");
      await new Promise((resolve) => {
        const timer = setTimeout(() => {
          child.kill("SIGKILL");
          resolve();
        }, 3_000);
        child.once("exit", () => {
          clearTimeout(timer);
          resolve();
        });
      });
    },
  };
}

function darkBannerHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 536px; height: 170px; background: transparent; overflow: hidden; }
.banner {
  position: relative;
  width: 536px;
  height: 170px;
  border-radius: 8px;
  overflow: hidden;
  background: #191918;
  border: 1px solid #2e2e2b;
  font-family: Pace, Inter, sans-serif;
}
.art {
  position: absolute;
  right: -12px;
  top: -12px;
  width: 348px;
  opacity: 0.96;
  display: block;
}
.scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #191918 0%, #191918f2 32%, #19191844 52%, #19191800 76%);
}
.content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 18px 22px 16px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}
.logo { height: 24px; display: block; }
h1 {
  font-size: 38px;
  line-height: 1.02;
  letter-spacing: -0.04em;
  font-weight: 500;
  color: #fcfcfa;
  white-space: nowrap;
  margin-top: 2px;
}
h1 svg {
  display: inline-block;
  height: 0.86em;
  vertical-align: -0.11em;
  margin-left: 0.04em;
}
.pill {
  display: inline-block;
  padding: 4px 9px;
  border-radius: 5px;
  background: #232321;
  border: 1px solid #3a3a36;
  font: 10px/1.2 PaceMono, Menlo, monospace;
  letter-spacing: 0.08em;
  color: #d2d2cd;
}
.pill span { color: #ff391a; margin-right: 6px; }
</style></head><body>
<div class="banner">
  <img class="art" src="${pngDataUri("assembly")}" alt="" />
  <div class="scrim"></div>
  <div class="content">
    <img class="logo" src="${svgDataUri("pace-reverse")}" alt="Pace" />
    <h1>Every job,<br>on <svg viewBox="0 0 131 33" shape-rendering="crispEdges"><defs><linearGradient id="recGrad" x1="0" x2="131" y1="0" y2="0" gradientUnits="userSpaceOnUse"><stop stop-color="#FCFCFA"/><stop offset=".35" stop-color="#E7C2BA"/><stop offset=".68" stop-color="#EC755F"/><stop offset="1" stop-color="#FF391A"/></linearGradient></defs><path d="${RECORD_WORD_PATH}" fill="url(#recGrad)"/></svg></h1>
    <div class="pill"><span>+</span>RENOVATION SOFTWARE</div>
  </div>
</div>
</body></html>`;
}

function lightBannerHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 536px; height: 118px; background: transparent; overflow: hidden; }
.banner {
  position: relative;
  width: 536px;
  height: 118px;
  border-radius: 8px;
  overflow: hidden;
  background: #f2f2ef;
  border: 1px solid #d2d2cd;
  font-family: Pace, Inter, sans-serif;
}
.art {
  position: absolute;
  right: -18px;
  top: -34px;
  width: 344px;
  opacity: 0.78;
  display: block;
}
.scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #f2f2ef 0%, #f2f2eff0 33%, #f2f2ef44 54%, #f2f2ef00 78%);
}
.content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-start;
}
.logo { height: 34px; display: block; }
.pill {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 5px;
  background: #fcfcfa;
  border: 1px solid #d2d2cd;
  font: 10px/1.2 PaceMono, Menlo, monospace;
  letter-spacing: 0.08em;
  color: #62625e;
}
.plus { color: #ff391a; }
</style></head><body>
<div class="banner">
  <img class="art" src="${pngDataUri("residence")}" alt="" />
  <div class="scrim"></div>
  <div class="content">
    <img class="logo" src="${svgDataUri("pace-signal")}" alt="Pace" />
    <div class="pill"><span class="plus">+</span>  EVERY JOB, ON RECORD.  <span class="plus">+</span></div>
  </div>
</div>
</body></html>`;
}

function portalStripHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 536px; height: 74px; background: transparent; overflow: hidden; }
.strip {
  position: relative;
  width: 536px;
  height: 74px;
  border-radius: 8px;
  overflow: hidden;
  background: #f2f2ef;
  border: 1px solid #d2d2cd;
}
.art {
  position: absolute;
  right: 8px;
  top: -28px;
  width: 348px;
  opacity: 0.72;
  display: block;
}
.scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, #f2f2ef 0%, #f2f2eff0 30%, #f2f2ef38 52%, #f2f2ef00 76%);
}
.content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 0 18px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.pill {
  display: inline-block;
  padding: 5px 10px;
  border-radius: 5px;
  background: #fcfcfa;
  border: 1px solid #d2d2cd;
  font: 10px/1.2 PaceMono, Menlo, monospace;
  letter-spacing: 0.08em;
  color: #191918;
}
.pill span { color: #ff391a; margin-right: 6px; }
.mark-wrap {
  width: 30px;
  height: 30px;
  border-radius: 6px;
  background: #fcfcfad9;
  border: 1px solid #d2d2cd;
  display: flex;
  align-items: center;
  justify-content: center;
}
.mark { height: 18px; display: block; }
</style></head><body>
<div class="strip">
  <img class="art" src="${pngDataUri("residence")}" alt="" />
  <div class="scrim"></div>
  <div class="content">
    <div class="pill"><span>+</span>SHARED PROJECT RECORD</div>
    <div class="mark-wrap"><img class="mark" src="${svgDataUri("mark-signal")}" alt="" /></div>
  </div>
</div>
</body></html>`;
}

function framedShotHtml(shotBuffer, label, widthCss = 536) {
  const b64 = shotBuffer.toString("base64");
  return `<!doctype html><html><head><meta charset="utf-8"><style>
${FONT_CSS}
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: ${widthCss}px; background: transparent; overflow: hidden; }
.frame {
  width: ${widthCss}px;
  border-radius: 8px;
  overflow: hidden;
  background: #f2f2ef;
  border: 1px solid #d2d2cd;
}
.bar {
  height: 28px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #d2d2cd;
  background: #f2f2ef;
  font: 10px/1 PaceMono, Menlo, monospace;
  letter-spacing: 0.08em;
  color: #62625e;
}
.left { display: flex; align-items: center; gap: 7px; }
.dot { width: 6px; height: 6px; border-radius: 999px; background: #ff391a; display: inline-block; }
.shot { display: block; width: 100%; height: auto; background: #fcfcfa; }
</style></head><body>
<div class="frame" id="frame">
  <div class="bar">
    <div class="left"><span class="dot"></span><span>${label}</span></div>
    <span>+</span>
  </div>
  <img class="shot" src="data:image/png;base64,${b64}" alt="" />
</div>
</body></html>`;
}

async function renderHtmlToPng(browser, html, width, height, outPath) {
  const page = await browser.newPage({
    viewport: { width: Math.max(width, 600), height: Math.max(height, 240) },
    deviceScaleFactor: 2,
  });
  try {
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(120);
    const png = await page.screenshot({
      type: "png",
      omitBackground: true,
      clip: { x: 0, y: 0, width, height },
    });
    return await optimizePng(png, outPath);
  } finally {
    await page.close();
  }
}

async function renderFramedShot(browser, shotBuffer, label, outPath) {
  const width = 536;
  const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 });
  try {
    await page.setContent(framedShotHtml(shotBuffer, label, width), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const box = await page.locator("#frame").boundingBox();
    if (!box) throw new Error(`Could not measure frame for ${label}`);
    const png = await page.screenshot({
      type: "png",
      omitBackground: true,
      clip: { x: 0, y: 0, width: Math.ceil(box.width), height: Math.ceil(box.height) },
    });
    return await optimizePng(png, outPath);
  } finally {
    await page.close();
  }
}

async function captureAppScreenshots(browser, baseUrl) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 960 }, deviceScaleFactor: 2 });
  try {
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const sample = page.locator("#sample");
    await sample.scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);

    // Hide sticky/fixed site header outside #sample so it doesn't overlap the captured app preview bar.
    await page.evaluate(() => {
      const sampleEl = document.querySelector("#sample");
      for (const el of document.querySelectorAll("header, nav")) {
        if (sampleEl?.contains(el)) continue;
        const pos = getComputedStyle(el).position;
        if (pos === "fixed" || pos === "sticky") {
          el.style.visibility = "hidden";
        }
      }
    });

    // 1. Homeowner client link view ("Maria's link" is default in #sample)
    const screen = page.locator("#sample .sample__screen.real");
    await screen.waitFor({ state: "visible" });
    const clientShot = await page.evaluate(() => {
      const root = document.querySelector("#sample .sample__screen.real");
      if (!root) return null;
      const r = root.getBoundingClientRect();
      const change = root.querySelector(".change");
      const cr = change?.getBoundingClientRect();
      const desiredBottom = cr ? Math.min(r.bottom, cr.bottom + 14) : Math.min(r.bottom, r.top + 680);
      const rawHeight = desiredBottom - r.top;
      const height = Math.max(540, Math.min(720, rawHeight));
      return { x: r.x, y: r.y, width: r.width, height, rawHeight, foundChange: Boolean(cr) };
    });
    if (!clientShot) throw new Error("Could not locate #sample .sample__screen.real for client link shot.");
    const clientBox = await screen.boundingBox();
    if (!clientBox) throw new Error("Client screen boundingBox unavailable.");
    const clientClipHeight = Math.round(
      Math.max(500, Math.min(clientBox.height, clientShot.foundChange ? clientShot.rawHeight : 680)),
    );
    await page.evaluate((y) => window.scrollTo(0, Math.max(0, y - 24)), clientBox.y + (await page.evaluate(() => window.scrollY)));
    await page.waitForTimeout(350);
    const clientBoxAfter = await screen.boundingBox();
    const clientPng = await page.screenshot({
      type: "png",
      clip: {
        x: Math.max(0, clientBoxAfter.x),
        y: Math.max(0, clientBoxAfter.y),
        width: clientBoxAfter.width,
        height: Math.min(clientClipHeight, 960 - Math.max(0, clientBoxAfter.y)),
      },
    });

    // 2. Contractor workspace view ("Your job page")
    await page.locator('#sample .sample__switch button:has-text("Your job page")').click();
    await page.waitForTimeout(800);
    await screen.waitFor({ state: "visible" });
    await page.evaluate(() => document.fonts.ready);
    const crewMetrics = await page.evaluate(() => {
      const root = document.querySelector("#sample .sample__screen.real");
      if (!root) return null;
      const r = root.getBoundingClientRect();
      const change = root.querySelector(".change");
      const cr = change?.getBoundingClientRect();
      const desiredBottom = cr ? Math.min(r.bottom, cr.bottom + 14) : Math.min(r.bottom, r.top + 660);
      return {
        height: Math.round(Math.max(560, Math.min(720, desiredBottom - r.top))),
        boxHeight: r.height,
        foundChange: Boolean(cr),
      };
    });
    const crewBox = await screen.boundingBox();
    if (!crewBox || !crewMetrics) throw new Error("Contractor screen boundingBox unavailable.");
    await page.evaluate((y) => window.scrollTo(0, Math.max(0, y - 24)), crewBox.y + (await page.evaluate(() => window.scrollY)));
    await page.waitForTimeout(450);
    const crewBoxAfter = await screen.boundingBox();
    const crewHeight = Math.min(crewMetrics.height, Math.round(crewBoxAfter.height), 960 - Math.max(0, Math.round(crewBoxAfter.y)));
    const crewPng = await page.screenshot({
      type: "png",
      clip: {
        x: Math.max(0, crewBoxAfter.x),
        y: Math.max(0, crewBoxAfter.y),
        width: crewBoxAfter.width,
        height: crewHeight,
      },
    });

    return { clientPng, crewPng };
  } finally {
    await page.close();
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const executablePath = resolveChromium();
  const browser = await chromium.launch({
    executablePath,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  let localServer = null;
  try {
    const results = [];
    results.push([
      "banner-pace-dark.png",
      await renderHtmlToPng(browser, darkBannerHtml(), 536, 170, path.join(OUT_DIR, "banner-pace-dark.png")),
    ]);
    results.push([
      "banner-pace-light.png",
      await renderHtmlToPng(browser, lightBannerHtml(), 536, 118, path.join(OUT_DIR, "banner-pace-light.png")),
    ]);
    results.push([
      "banner-portal-strip.png",
      await renderHtmlToPng(browser, portalStripHtml(), 536, 74, path.join(OUT_DIR, "banner-portal-strip.png")),
    ]);

    let baseUrl = process.env.SITE_URL?.replace(/\/+$/, "");
    if (!baseUrl) {
      localServer = await startLocalNextServer();
      baseUrl = localServer.baseUrl;
    }
    const { clientPng, crewPng } = await captureAppScreenshots(browser, baseUrl);
    results.push([
      "shot-client-link.png",
      await renderFramedShot(browser, clientPng, "CLIENT LINK  ·  NO LOGIN REQUIRED", path.join(OUT_DIR, "shot-client-link.png")),
    ]);
    results.push([
      "shot-workspace.png",
      await renderFramedShot(browser, crewPng, "CONTRACTOR WORKSPACE  ·  18 PALMER AVE", path.join(OUT_DIR, "shot-workspace.png")),
    ]);

    for (const [name, bytes] of results) {
      console.log(`  ok  emails/assets/${name} (${(bytes / 1024).toFixed(1)} KB)`);
    }
  } finally {
    await localServer?.stop();
    await browser.close();
  }
}

main().catch((err) => {
  console.error("[loops:assets]", err instanceof Error ? err.message : err);
  process.exit(1);
});
