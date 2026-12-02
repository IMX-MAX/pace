// Loads every built page and reports runtime errors + horizontal overflow.
import fs from "fs";
const pages = fs.readdirSync("dist").filter((f) => f.endsWith(".html"));
for (const [w, h] of [[1440, 900], [390, 844]]) for (const page of pages) for (const theme of ["light", "dark"]) {
  const t = await (await fetch(`http://localhost:29229/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); let id = 0; const pend = new Map(); const errors = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data);
    if (d.method === "Runtime.exceptionThrown") errors.push((d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text).split("\n")[0]);
    if (d.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(d.params.type)) errors.push(d.params.args.map((a) => a.value || a.description).join(" ").slice(0, 160));
    pend.get(d.id)?.(d); };
  await new Promise((r) => (ws.onopen = r));
  const send = (method, params = {}) => new Promise((r) => { pend.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send("Page.navigate", { url: `file://${process.cwd()}/dist/${page}?theme=${theme}&reset=1` });
  await new Promise((r) => setTimeout(r, 1800));
  const o = (await send("Runtime.evaluate", { expression: "JSON.stringify({ox: document.documentElement.scrollWidth - innerWidth})", returnByValue: true })).result.result.value;
  const ox = JSON.parse(o).ox;
  if (errors.length || ox > 0) console.log(`${page} ${theme} ${w}px`, errors.length ? errors : "", ox > 0 ? `overflow-x ${ox}px` : "");
  await fetch(`http://localhost:29229/json/close/${t.id}`);
}
console.log("sweep done"); process.exit(0);
