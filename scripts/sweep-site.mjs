// Loads every marketing route in light/dark at desktop/phone widths against a running `next start`.
// Reports runtime errors and horizontal overflow; `--shots` also saves full-page screenshots to shots/.
import fs from "fs";

const base = process.env.SITE_URL ?? "http://localhost:3100";
const routes = ["/", "/product", "/pricing", "/resources", "/resources/change-order-template", "/blog", "/blog/a-new-look-for-pace", "/faq", "/demo", "/privacy", "/terms", "/sign-in", "/sign-up", "/app", "/p/demo"];
const shots = process.argv.includes("--shots");
fs.mkdirSync("shots", { recursive: true });

for (const [w, h] of [[1440, 900], [390, 844]]) for (const route of routes) for (const theme of ["light", "dark"]) {
  const t = await (await fetch("http://localhost:29229/json/new?about:blank", { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  let id = 0;
  const pend = new Map(), errors = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.method === "Runtime.exceptionThrown") errors.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split("\n")[0]);
    if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) errors.push(d.params.args.map((a) => a.value || a.description).join(" ").slice(0, 160));
    pend.get(d.id)?.(d);
  };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.result.value;
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `localStorage.setItem("pace-theme", "${theme}")` });
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send("Page.navigate", { url: base + route });
  await new Promise((r) => setTimeout(r, 1500));
  // Scroll through the page so reveal/scrub code runs, then come back to the top.
  await evaluate(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); await new Promise(r => setTimeout(r, 400)); })()`);
  const ox = await evaluate("document.documentElement.scrollWidth - innerWidth");
  if (errors.length || ox > 0) console.log(`${route} ${theme} ${w}px`, errors.length ? errors : "", ox > 0 ? `overflow-x ${ox}px` : "");
  if (shots && (w > 600 || theme === "light")) {
    const name = `${route === "/" ? "home" : route.slice(1).replaceAll("/", "-")}-${theme}-${w}`;
    const height = await evaluate("document.documentElement.scrollHeight");
    const shot = await send("Page.captureScreenshot", {
      format: "jpeg",
      quality: 80,
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: w, height: Math.min(height, 9000), scale: 1 },
    });
    fs.writeFileSync(`shots/${name}.jpg`, Buffer.from(shot.result.data, "base64"));
  }
  await fetch(`http://localhost:29229/json/close/${t.id}`);
}
console.log("sweep done");
process.exit(0);
