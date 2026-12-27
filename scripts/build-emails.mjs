// Turns emails/catalog.mjs into the Loops templates (emails/lmx), a page to look through them (emails/preview.html)
// and the list in docs/emails.md.
// Usage: bun run emails:build
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { emails, groups, sampleFor, samples } from "../emails/catalog.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const INK = "#191918";
const SOFT = "#454541";
const GREY = "#62625E";
const PAPER = "#F2F2EF";
const CHALK = "#FCFCFA";
const LINE = "#E2E2DD";
const SIGNAL = "#FF391A";

export const isClient = (e) => e.group === "homeowner";
export const isNews = (e) => e.kind === "news";
export const artOf = (e) => [e.art, ...e.body.filter((b) => b.t === "pic").map((b) => b.name)].filter(Boolean);

const FALLBACKS = { orgName: "Your contractor", projectName: "your project", clientName: "", clientFirst: "there", contractorFirst: "there", ctaLabel: "Open my page", heading: "There's an update on your project.", body: "Open your page to see it.", subject: "News about your project", title: "See what's new", inviterName: "A teammate", roleLabel: "Team member" };

const textsOf = (e) => JSON.stringify([e.subject, e.preview, e.body]);
export function varsOf(e) {
  const found = new Set([...textsOf(e).matchAll(/\{([a-zA-Z0-9]+)\}/g)].map((m) => m[1]));
  if (isClient(e)) for (const v of ["orgName", "projectName", "portalUrl", "logoUrl", "replyTo"]) found.add(v);
  for (const b of e.body) if (b.when) found.add(b.when);
  if (e.id === "team-invite" || e.id === "demo-alert") found.add("replyTo");
  found.delete("SITE_URL");
  return [...found].sort();
}
export const fallbacksOf = (e) => Object.fromEntries(varsOf(e).map((v) => [v, FALLBACKS[v] ?? ""]));

/* ------------------------------------------------------------------ Loops */

/** `{name}` as Loops writes it. */
export const withData = (s) => s.replace(/(^|[^{])\{([a-zA-Z0-9]+)\}(?!\})/g, "$1{data.$2}");
const x = (s) => withData(s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"));
const rich = (s, color) =>
  s
    .split("**")
    .map((part, i) => (part ? part.split("\n").map((l) => (i % 2 ? `<Strong textColor="${INK}">${x(l)}</Strong>` : `<Text textColor="${color}">${x(l)}</Text>`)).join("<Br />") : ""))
    .join("");
const BLOCKS = new Set(["big", "rows", "said", "steps", "code"]);
const para = (s, size, color, bottom, top = 0) => `<Paragraph fontSize="${size}" lineHeight="${size > 17 ? 130 : 155}"${top ? ` paddingTop="${top}"` : ""} paddingBottom="${bottom}">${rich(s, color)}</Paragraph>`;
const onlyVar = (s) => s.match(/^\{([a-zA-Z0-9]+)\}$/)?.[1];
const art = (name, alt = "") => `{{ART:${name}|${alt}}}`;

const lmxBlock = {
  h: (b) => `<H1 fontSize="30" lineHeight="112" paddingBottom="14">${x(b.text)}</H1>`,
  h2: (b) => `<H2 fontSize="20" lineHeight="125" paddingTop="14" paddingBottom="8">${x(b.text)}</H2>`,
  p: (b, after) => para(b.text, 16, SOFT, 18, after ? 18 : 0),
  small: (b, after) => para(b.text, 14, GREY, 14, after ? 18 : 0),
  big: (b) =>
    `<Section${b.when ? ` if="{data.${b.when}}"` : ""} blockColor="${PAPER}" blockBorderRadius="14" paddingTop="20" paddingBottom="20" paddingLeft="22" paddingRight="22">
  <Paragraph fontSize="34" lineHeight="110" paddingBottom="4"><Strong textColor="${INK}">${x(b.value)}</Strong></Paragraph>
  <Paragraph fontSize="14" lineHeight="145"><Text textColor="${GREY}">${x(b.label)}</Text></Paragraph>
</Section>`,
  rows: (b) =>
    b.list
      .map(
        ([k, v]) => `<Section${onlyVar(v) ? ` if="{data.${onlyVar(v)}}"` : ""} paddingTop="12" paddingBottom="0" paddingLeft="0" paddingRight="0">
  <Columns gap="16" widths="38,62" verticalAlignment="top" stackOnMobile="false">
    <ColumnItem><Paragraph fontSize="15" lineHeight="145"><Text textColor="${GREY}">${x(k)}</Text></Paragraph></ColumnItem>
    <ColumnItem><Paragraph fontSize="15" lineHeight="145"><Strong textColor="${INK}">${x(v)}</Strong></Paragraph></ColumnItem>
  </Columns>
  <Divider color="${LINE}" borderWidth="1" paddingTop="12" paddingBottom="0" />
</Section>`,
      )
      .join("\n"),
  said: (b) =>
    `<Section${b.when ? ` if="{data.${b.when}}"` : ""} blockColor="${PAPER}" blockBorderRadius="14" paddingTop="18" paddingBottom="18" paddingLeft="22" paddingRight="22">
  <Paragraph fontSize="17" lineHeight="150"><Text textColor="${INK}">${x(b.text)}</Text></Paragraph>
</Section>`,
  steps: (b) =>
    b.list
      .map(
        ([title, text], i) => `<Columns gap="14" widths="8,92" verticalAlignment="top" stackOnMobile="false">
  <ColumnItem><Paragraph fontSize="20" lineHeight="125"><Strong textColor="${SIGNAL}">${i + 1}</Strong></Paragraph></ColumnItem>
  <ColumnItem><Paragraph fontSize="16" lineHeight="150" paddingBottom="16"><Strong textColor="${INK}">${x(title)}</Strong><Br /><Text textColor="${SOFT}">${x(text)}</Text></Paragraph></ColumnItem>
</Columns>`,
      )
      .join("\n"),
  code: (b) => `<Section blockColor="${PAPER}" blockBorderRadius="14" paddingTop="22" paddingBottom="22" paddingLeft="22" paddingRight="22">
  <Paragraph fontSize="40" lineHeight="110" textAlign="center"><Strong textColor="${INK}">${x(b.value)}</Strong></Paragraph>
</Section>`,
  button: (b, after) => `<Button href="${withData(b.href)}" align="left" paddingTop="${after ? 22 : 6}" paddingBottom="22">${x(b.label)}</Button>`,
  link: (b) => `<Paragraph fontSize="16" lineHeight="150" paddingBottom="12"><Link href="${withData(b.href)}">${x(b.label)}</Link></Paragraph>`,
  pic: (b) => art(b.name, b.alt),
};

const style = (e) => `<Style
  backgroundColor="${PAPER}"
  backgroundXPadding="12"
  backgroundYPadding="28"
  bodyColor="${CHALK}"
  bodyXPadding="24"
  bodyYPadding="24"
  bodyFontFamily="Inter"
  bodyFontCategory="sans-serif"
  borderColor="${CHALK}"
  borderWidth="0"
  borderRadius="22"
  buttonBodyColor="${isClient(e) ? INK : SIGNAL}"
  buttonTextColor="${isClient(e) ? CHALK : INK}"
  buttonBorderRadius="12"
  buttonBodyXPadding="24"
  buttonBodyYPadding="15"
  buttonTextFontSize="16"
  buttonTextFormat="1"
  dividerColor="${LINE}"
  dividerBorderWidth="1"
  textBaseColor="${INK}"
  textBaseFontSize="16"
  textBaseLineHeight="155"
  textLinkColor="${INK}"
  heading1Color="${INK}"
  heading1FontSize="30"
  heading1LineHeight="112"
  heading2Color="${INK}"
  heading2FontSize="20"
  heading2LineHeight="125"
/>`;

const CLIENT_FOOT = "Sent by {orgName} using Pace. Replies go straight to them.";
const PACE_FOOT = "Pace Labs Inc., Toronto, Canada";

export function toLmx(e) {
  if (isNews(e) && varsOf(e).length) throw new Error(`${e.id} is marketing, so it can't use {${varsOf(e).join("}, {")}}`);
  const top = isClient(e)
    ? `<Section if="{data.logoUrl}" paddingTop="0" paddingBottom="0" paddingLeft="0" paddingRight="0">
  <Image src="{{ART_URL:pace-signal}}" dynamicSrc="{data.logoUrl}" alt="{data.orgName}" width="72" align="left" paddingBottom="10" />
</Section>
<Paragraph fontSize="17" lineHeight="130" paddingBottom="18"><Strong textColor="${INK}">{data.orgName}</Strong></Paragraph>`
    : "{{LOGO}}";
  return [style(e), top, e.art && art(e.art, e.alt), ...e.body.map((b, i) => lmxBlock[b.t](b, BLOCKS.has(e.body[i - 1]?.t))), !isNews(e) && `<Paragraph fontSize="13" lineHeight="150" paddingTop="16"><Text textColor="${GREY}">${x(isClient(e) ? CLIENT_FOOT : PACE_FOOT)}</Text></Paragraph>`].filter(Boolean).join("\n") + "\n";
}

/* ---------------------------------------------------------------- Preview */

const HREF = "#";
export function fill(e, s) {
  const values = { ...samples, ...sampleFor[e.id] };
  return s.replaceAll("{{SITE_URL}}", "").replace(/\{([a-zA-Z0-9]+)\}/g, (_, k) => {
    if (!(k in values)) throw new Error(`${e.id}: no sample for {${k}}`);
    return values[k];
  });
}
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The email as plain HTML with sample details in it. `src` turns a picture's name into an address. */
export function toHtml(e, src, sizes) {
  const f = (s) => esc(fill(e, s));
  const inline = (s) => f(s).split("**").map((t, i) => (i % 2 ? `<strong style="color: ${INK}; font-weight: 600">${t}</strong>` : t)).join("").replaceAll("\n", "<br>");
  const has = (v) => !v || Boolean({ ...samples, ...sampleFor[e.id] }[v]);
  const picture = (name, alt = "", gap = 26) => `<img src="${src(name)}" alt="${esc(alt)}" width="552" height="${sizes[name]}" style="display: block; width: 100%; height: auto; margin: 0 0 ${gap}px">`;
  const pText = (s, size, color, gap) => `<p style="margin: 0 0 ${gap}px; font-size: ${size}px; line-height: 1.55; color: ${color}">${inline(s)}</p>`;
  const card = (inner) => `<div style="margin: 0 0 16px; padding: 20px 22px; border-radius: 14px; background: ${PAPER}">${inner}</div>`;
  const draw = {
    h: (b) => `<h1 style="margin: 0 0 14px; font-size: 30px; line-height: 1.12; letter-spacing: -0.028em; font-weight: 600; color: ${INK}; text-wrap: balance">${f(b.text)}</h1>`,
    h2: (b) => `<h2 style="margin: 14px 0 8px; font-size: 20px; line-height: 1.25; letter-spacing: -0.018em; font-weight: 600; color: ${INK}">${f(b.text)}</h2>`,
    p: (b) => pText(b.text, 16, SOFT, 18),
    small: (b) => pText(b.text, 14, GREY, 14),
    big: (b) => (has(b.when) ? card(`<div style="font-size: 34px; line-height: 1.1; letter-spacing: -0.03em; font-weight: 600; color: ${INK}">${f(b.value)}</div><div style="margin-top: 6px; font-size: 14px; line-height: 1.45; color: ${GREY}">${f(b.label)}</div>`) : ""),
    rows: (b) =>
      `<div style="margin: 0 0 18px">${b.list
        .filter(([, v]) => fill(e, v))
        .map(([k, v]) => `<div style="display: grid; grid-template-columns: 38fr 62fr; gap: 16px; padding: 12px 0; border-bottom: 1px solid ${LINE}; font-size: 15px; line-height: 1.45"><span style="color: ${GREY}">${f(k)}</span><span style="color: ${INK}; font-weight: 600; overflow-wrap: anywhere">${f(v)}</span></div>`)
        .join("")}</div>`,
    said: (b) => (has(b.when) ? card(`<p style="margin: 0; font-size: 17px; line-height: 1.5; color: ${INK}">${f(b.text)}</p>`) : ""),
    steps: (b) =>
      `<div style="display: flex; flex-direction: column; gap: 16px; margin: 4px 0 20px">${b.list
        .map(([t, s], i) => `<div style="display: grid; grid-template-columns: 26px 1fr; gap: 14px"><span style="font-size: 20px; line-height: 1.25; font-weight: 600; color: ${SIGNAL}">${i + 1}</span><span style="font-size: 16px; line-height: 1.5; color: ${SOFT}"><strong style="color: ${INK}; font-weight: 600">${f(t)}</strong><br>${f(s)}</span></div>`)
        .join("")}</div>`,
    code: (b) => card(`<div style="padding: 2px 0; font-size: 40px; line-height: 1.1; letter-spacing: 0.04em; font-weight: 600; text-align: center; color: ${INK}">${f(b.value)}</div>`),
    button: (b) => `<a href="${HREF}" style="display: inline-block; margin: 6px 0 22px; padding: 15px 24px; border-radius: 12px; background: ${isClient(e) ? INK : SIGNAL}; color: ${isClient(e) ? CHALK : INK}; font-size: 16px; line-height: 1.2; font-weight: 600; text-decoration: none">${f(b.label)}</a>`,
    link: (b) => `<p style="margin: 0 0 12px; font-size: 16px; line-height: 1.5"><a href="${HREF}" style="color: ${INK}; text-decoration: underline; text-underline-offset: 3px">${f(b.label)}</a></p>`,
    pic: (b) => `<div style="margin-top: 30px">${picture(b.name, b.alt, 18)}</div>`,
  };
  const top = isClient(e)
    ? `<div style="display: flex; flex-direction: column; align-items: flex-start; gap: 10px; margin-bottom: 18px"><svg width="44" height="44" viewBox="0 0 44 44" role="img" aria-label="Northline Renovations logo"><rect width="44" height="44" rx="10" fill="#1F4B43"></rect><path d="M9 31 L22 13 L35 31" fill="none" stroke="#F4EFE4" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"></path><path d="M16 31 H28" fill="none" stroke="#E2A93B" stroke-width="4" stroke-linecap="round"></path></svg><span style="font-size: 17px; line-height: 1.3; font-weight: 600; color: ${INK}">${f("{orgName}")}</span></div>`
    : `<img src="${src("pace-signal")}" alt="Pace" width="104" style="display: block; width: 104px; height: auto; margin: 0 0 20px">`;
  const foot = isNews(e)
    ? `<p style="margin: 22px 24px 0; font-size: 13px; line-height: 1.55; text-align: center; color: ${GREY}">Pace Labs Inc. · [YOUR MAILING ADDRESS]<br><a href="${HREF}" style="color: ${GREY}">Unsubscribe</a></p>`
    : "";
  const sign = isNews(e) ? "" : `<p style="margin: 16px 0 0; font-size: 13px; line-height: 1.5; color: ${GREY}">${f(isClient(e) ? CLIENT_FOOT : PACE_FOOT)}</p>`;
  return `<div style="max-width: 600px; margin: 0 auto"><div style="box-sizing: border-box; padding: 24px; border-radius: 22px; background: ${CHALK}">${top}${e.art ? picture(e.art, e.alt) : ""}${e.body.map((b) => draw[b.t](b)).join("")}${sign}</div>${foot}</div>`;
}

export const fromOf = (e) => (isClient(e) ? `${samples.orgName} via Pace` : "Pace");

export async function pictureSizes() {
  const dir = path.join(ROOT, "emails/assets");
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".png"));
  return Object.fromEntries(await Promise.all(files.map(async (f) => [path.parse(f).name, (await sharp(path.join(dir, f)).metadata()).height / 2])));
}

async function build() {
  const sizes = await pictureSizes();
  const ids = new Set();
  for (const e of emails) {
    if (ids.has(e.id)) throw new Error(`Two emails are called ${e.id}`);
    ids.add(e.id);
    for (const a of artOf(e)) if (!sizes[a]) throw new Error(`${e.id}: no picture called ${a}. Run bun run loops:assets.`);
  }
  const out = path.join(ROOT, "emails/lmx");
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  for (const e of emails) fs.writeFileSync(path.join(out, `${e.id}.lmx`), toLmx(e));

  const nav = groups.map((g) => `<b>${g.name}</b>${emails.filter((e) => e.group === g.id).map((e) => `<a href="#${e.id}">${esc(e.name)}</a>`).join("")}`).join("");
  const list = emails
    .map((e) => `<section id="${e.id}"><h2>${esc(e.name)}</h2><p>${esc(e.when)}${e.app === "next" ? " <i>Nothing sends this yet.</i>" : ""}</p><p><b>${esc(fill(e, e.subject))}</b><br>${esc(fill(e, e.preview))}</p>${toHtml(e, (n) => `assets/${n}.png`, sizes)}</section>`)
    .join("\n");
  fs.writeFileSync(
    path.join(ROOT, "emails/preview.html"),
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Pace emails</title><style>@font-face{font-family:Inter;src:url(../public/fonts/InterVariable.woff2);font-weight:100 900}body{margin:0;font:15px/1.5 Inter,system-ui,sans-serif;background:${PAPER};color:${INK}}nav{position:fixed;inset:0 auto 0 0;width:230px;overflow:auto;padding:24px;box-sizing:border-box}nav b{display:block;margin:18px 0 4px}nav a{display:block;padding:3px 0;color:${GREY};text-decoration:none}nav a:hover{color:${INK}}main{margin-left:230px;padding:24px}main>section{max-width:600px;margin:0 auto 96px}section>h2{margin:0;font-size:22px}@media(max-width:860px){nav{display:none}main{margin:0;padding:12px}}</style><nav>${nav}</nav><main>${list}</main></html>\n`,
  );

  const table = groups
    .map((g) => `## ${g.name}\n\n${g.about}\n\n| Email | When it goes out | Subject | Who sends it | Template |\n| --- | --- | --- | --- | --- |\n${emails.filter((e) => e.group === g.id).map((e) => `| ${e.name} | ${e.when} | ${e.subject.replaceAll("|", "\\|")} | ${{ now: "By Pace", loops: "By a Loops workflow", hand: "By you, in Loops", next: "Not yet" }[e.app]} | \`${e.id}\`${e.env ? ` · \`${e.env}\`` : e.trigger ? ` · ${e.trigger}` : ""} |`).join("\n")}`)
    .join("\n\n");
  fs.writeFileSync(path.join(ROOT, "docs/emails.md"), `# Pace emails\n\nBuilt from \`emails/catalog.mjs\` by \`bun run emails:build\`. Don't edit this list by hand.\n\n"Sent today" means the app has the code to send it once Loops is set up. The rest are designed and ready to be connected.\n\n${table}\n`);
  console.log(`${emails.length} emails built`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await build();
