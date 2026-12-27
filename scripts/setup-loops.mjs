// Provisions Pace's custom contact properties, artwork/screenshot assets, and branded
// transactional email templates in Loops.so via the REST + Content API.
// Usage: LOOPS_API_KEY=... [LOOPS_FROM_EMAIL=hello] [LOOPS_FROM_NAME=Pace] bun run loops:setup [--draft-only] [--no-assets] [--no-logo]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { emails } from "../emails/catalog.mjs";
import { artOf, fallbacksOf, isClient, isNews, toLmx, varsOf, withData } from "./build-emails.mjs";

const API = process.env.LOOPS_API_BASE || "https://app.loops.so/api/v1";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const CUSTOM_PROPERTIES = [
  { name: "company", type: "string" },
  { name: "trade", type: "string" },
  { name: "city", type: "string" },
  { name: "role", type: "string" },
  { name: "orgId", type: "string" },
  { name: "crewSize", type: "string" },
  { name: "hasWorkspace", type: "boolean" },
  { name: "hasCreatedJob", type: "boolean" },
  { name: "hasSentQuote", type: "boolean" },
];

const LOGO = "pace-signal";
const once = (list) => [...new Set(list)];

const TEMPLATES = emails
  .filter((e) => !isNews(e))
  .map((e) => ({
    envVar: e.env,
    name: `Pace: ${e.name}`,
    email: e,
    subject: withData(e.subject),
    previewText: withData(e.preview),
    replyTo: varsOf(e).includes("replyTo"),
    useOrgFromName: isClient(e),
    fallbacks: fallbacksOf(e),
  }));

function loadEnvLocal(envPath = path.join(ROOT, ".env.local")) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (!key || key in process.env) continue;
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

function asArray(payload, keys) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key];
    }
  }
  return [];
}

async function apiRequest(apiKey, route, { method = "GET", body } = {}) {
  const res = await fetch(`${API}${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const text = await res.text().catch(() => "");
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  return { ok: res.ok, status: res.status, text, json };
}

async function ensureProperties(apiKey, log, warn) {
  const existing = await apiRequest(apiKey, "/contacts/properties?list=all");
  if (!existing.ok) {
    warn(`Could not list contact properties (${existing.status}): ${existing.text.slice(0, 200)}`);
    return;
  }
  const existingKeys = new Set(asArray(existing.json, ["data", "properties"]).map((p) => p.key ?? p.name));
  let created = 0;
  for (const prop of CUSTOM_PROPERTIES) {
    if (existingKeys.has(prop.name)) continue;
    const res = await apiRequest(apiKey, "/contacts/properties", { method: "POST", body: prop });
    if (res.ok) {
      created++;
      log(`  + Created contact property: ${prop.name} (${prop.type})`);
    } else if (res.status !== 409) {
      warn(`  ! Failed to create property ${prop.name} (${res.status}): ${res.text.slice(0, 200)}`);
    }
  }
  log(created ? `Properties: ${created} created.` : "Properties: all 9 already exist.");
}

async function uploadAsset(apiKey, key, log, warn) {
  const asset = { key, file: `emails/assets/${key}.png` };
  const fullPath = path.join(ROOT, asset.file);
  if (!fs.existsSync(fullPath)) {
    warn(`Asset file ${asset.file} not found; using fallback markup.`);
    return null;
  }
  const bytes = fs.readFileSync(fullPath);
  const created = await apiRequest(apiKey, "/uploads", {
    method: "POST",
    body: { contentType: "image/png", contentLength: bytes.byteLength },
  });
  if (!created.ok || !created.json?.presignedUrl || !created.json?.emailAssetId) {
    warn(`Upload init skipped for ${asset.key} (${created.status}); using fallback markup.`);
    return null;
  }
  const putRes = await fetch(created.json.presignedUrl, {
    method: "PUT",
    headers: { "Content-Type": "image/png", "Content-Length": String(bytes.byteLength) },
    body: bytes,
    signal: AbortSignal.timeout(20_000),
  });
  if (!putRes.ok) {
    warn(`Binary upload failed for ${asset.key} (${putRes.status}); using fallback markup.`);
    return null;
  }
  const done = await apiRequest(apiKey, `/uploads/${created.json.emailAssetId}/complete`, { method: "POST" });
  if (!done.ok || !done.json?.finalUrl) {
    warn(`Upload completion failed for ${asset.key} (${done.status}); using fallback markup.`);
    return null;
  }
  log(`  + Uploaded ${asset.key}: ${done.json.finalUrl}`);
  return done.json.finalUrl;
}

async function uploadAllAssets(apiKey, log, warn) {
  const urls = {};
  for (const key of once([LOGO, ...emails.flatMap(artOf)])) urls[key] = await uploadAsset(apiKey, key, log, warn);
  return urls;
}

/** Fills in picture addresses and the site's address. A picture that didn't upload is left out. */
export function finishLmx(raw, urls, site) {
  let out = raw.replaceAll("{{SITE_URL}}", site);
  if (!urls[LOGO]) out = out.replace(/<Section if="\{data\.logoUrl\}"[\s\S]*?<\/Section>\n/, "");
  out = out.replaceAll(`{{ART_URL:${LOGO}}}`, urls[LOGO] ?? "");
  out = out.replace("{{LOGO}}", urls[LOGO] ? `<Image src="${urls[LOGO]}" alt="Pace" width="104" align="left" paddingBottom="20" />` : '<Paragraph fontSize="20" lineHeight="120" paddingBottom="18"><Strong textColor="#191918">Pace</Strong></Paragraph>');
  return out.replace(/\{\{ART:([a-z-]+)\|([^}]*)\}\}\n?/g, (_, name, alt) => (urls[name] ? `<Image src="${urls[name]}" alt="${alt}" width="552" align="center" paddingBottom="24" />\n` : ""));
}

async function provisionTemplates(apiKey, { fromEmail, fromName, assetUrls, site, draftOnly }, log, warn) {
  const listRes = await apiRequest(apiKey, "/transactional-emails?perPage=100");
  if (!listRes.ok) {
    throw new Error(`Could not list transactional emails (${listRes.status}): ${listRes.text.slice(0, 300)}`);
  }
  const byName = new Map(asArray(listRes.json, ["data", "transactionalEmails", "items"]).map((t) => [t.name, t]));
  const ids = {};
  const unpublished = [];

  for (const spec of TEMPLATES) {
    let record = byName.get(spec.name);
    if (!record) {
      const created = await apiRequest(apiKey, "/transactional-emails", { method: "POST", body: { name: spec.name } });
      if (!created.ok || !created.json?.id) {
        throw new Error(`Failed to create "${spec.name}" (${created.status}): ${created.text.slice(0, 300)}`);
      }
      record = created.json;
      log(`  + Created template: ${spec.name} (${record.id})`);
    } else {
      log(`  ~ Updating template: ${spec.name} (${record.id})`);
    }

    let draftId = record.draftEmailMessageId;
    let revId = record.draftEmailMessageContentRevisionId;
    if (!draftId) {
      const drafted = await apiRequest(apiKey, `/transactional-emails/${record.id}/draft`, { method: "POST" });
      if (!drafted.ok) {
        throw new Error(`Failed to ensure draft for "${spec.name}" (${drafted.status}): ${drafted.text.slice(0, 300)}`);
      }
      draftId = drafted.json?.draftEmailMessageId ?? drafted.json?.id;
      revId = drafted.json?.draftEmailMessageContentRevisionId ?? drafted.json?.contentRevisionId ?? revId;
    }
    if (!revId && draftId) {
      const msg = await apiRequest(apiKey, `/email-messages/${draftId}`);
      if (msg.ok) revId = msg.json?.contentRevisionId ?? revId;
    }
    if (!draftId) {
      throw new Error(`No draftEmailMessageId returned for "${spec.name}".`);
    }

    const lmx = finishLmx(toLmx(spec.email), assetUrls, site);

    const payload = {
      ...(revId ? { expectedRevisionId: revId } : {}),
      subject: spec.subject,
      previewText: spec.previewText,
      fromName: spec.useOrgFromName ? "{data.orgName} via Pace" : fromName,
      fromEmail,
      ...(spec.replyTo ? { replyToEmail: "{data.replyTo}" } : {}),
      emailFormat: "styled",
      lmx,
      dataVariablesFallbacks: spec.fallbacks,
    };

    let updated = await apiRequest(apiKey, `/email-messages/${draftId}`, { method: "POST", body: payload });
    if (!updated.ok && spec.replyTo && (updated.status === 400 || updated.status === 422) && /reply/i.test(updated.text)) {
      warn(`    Loops rejected dynamic replyToEmail for "${spec.name}"; retrying without it. Set Reply-To in Sending settings if needed.`);
      const withoutReply = { ...payload };
      delete withoutReply.replyToEmail;
      updated = await apiRequest(apiKey, `/email-messages/${draftId}`, { method: "POST", body: withoutReply });
    }
    if (!updated.ok) {
      throw new Error(`Failed to update draft for "${spec.name}" (${updated.status}): ${updated.text.slice(0, 400)}`);
    }
    if (Array.isArray(updated.json?.warnings) && updated.json.warnings.length) {
      warn(`    LMX warnings for "${spec.name}": ${JSON.stringify(updated.json.warnings)}`);
    }

    if (draftOnly) {
      unpublished.push(`${spec.name} (--draft-only)`);
    } else {
      const published = await apiRequest(apiKey, `/transactional-emails/${record.id}/publish`, { method: "POST" });
      if (published.ok) {
        log(`    Published ${spec.name}`);
      } else if (published.status === 422) {
        unpublished.push(`${spec.name} (verify your sending domain in Loops, then publish or re-run)`);
        warn(`    Saved styled draft for "${spec.name}", but publish returned 422 (usually unverified sending domain).`);
      } else {
        throw new Error(`Failed to publish "${spec.name}" (${published.status}): ${published.text.slice(0, 300)}`);
      }
    }

    if (spec.envVar) ids[spec.envVar] = record.id;
  }

  return { ids, unpublished };
}

async function listMailingLists(apiKey, warn) {
  const res = await apiRequest(apiKey, "/lists");
  if (!res.ok) {
    warn(`Could not list mailing lists (${res.status}).`);
    return [];
  }
  return asArray(res.json, ["data", "lists"]);
}

export async function setupLoops({
  apiKey,
  fromEmail = "hello",
  fromName = "Pace",
  draftOnly = false,
  noAssets = false,
  noLogo = false,
  site = "",
  log = console.log,
  warn = console.warn,
} = {}) {
  const key = apiKey?.trim();
  if (!key) {
    throw new Error("LOOPS_API_KEY is required. Export it or add it to .env.local before running bun run loops:setup.");
  }
  const origin = site.trim().replace(/\/+$/, "");
  if (!/^https:\/\//.test(origin)) throw new Error("Set APP_URL or NEXT_PUBLIC_SITE_URL to the live https address, so the buttons in the emails work.");
  const localPart = (fromEmail || "hello").trim().split("@")[0].trim() || "hello";
  const senderName = (fromName || "Pace").trim() || "Pace";
  const skipAssets = noAssets || noLogo;

  log("Setting up Loops.so for Pace...");
  await ensureProperties(key, log, warn);
  const assets = skipAssets ? {} : await uploadAllAssets(key, log, warn);
  const { ids, unpublished } = await provisionTemplates(key, { fromEmail: localPart, fromName: senderName, assetUrls: assets, site: origin, draftOnly }, log, warn);
  const lists = await listMailingLists(key, warn);

  log("\n--- Paste into Vercel > Settings > Environment Variables ---");
  log("LOOPS_API_KEY=<your-loops-api-key>");
  for (const [envVar, value] of Object.entries(ids)) {
    log(`${envVar}=${value}`);
  }
  log("# Optional internal demo request alerts:");
  log("# LOOPS_INTERNAL_NOTIFY_EMAIL=you@yourdomain.com");
  if (lists.length) {
    log("\n# Existing Loops mailing lists (map to LOOPS_LIST_* if desired):");
    for (const l of lists) log(`# ${l.name ?? "List"}: ${l.id}`);
  } else {
    log("# Optional mailing lists: LOOPS_LIST_UPDATES_ID, LOOPS_LIST_DEMO_ID, LOOPS_LIST_CONTRACTORS_ID");
  }

  // Marketing emails are pasted into a campaign or workflow by hand, so they're written out finished.
  const ready = path.join(ROOT, "emails/ready");
  fs.mkdirSync(ready, { recursive: true });
  for (const e of emails.filter(isNews)) fs.writeFileSync(path.join(ready, `${e.id}.lmx`), finishLmx(toLmx(e), assets, origin));
  log(`\nMarketing emails, ready to paste into Loops, are in ${path.relative(ROOT, ready)}/`);

  if (unpublished.length) {
    log("\nSaved as draft (not published yet):");
    for (const item of unpublished) log(`  - ${item}`);
  }
  log("\nRemember to redeploy Vercel after saving environment variables.");
  return { ids, unpublished, lists, assets, logoUrl: assets[LOGO] ?? null };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  loadEnvLocal();
  const args = new Set(process.argv.slice(2));
  setupLoops({
    apiKey: process.env.LOOPS_API_KEY,
    fromEmail: process.env.LOOPS_FROM_EMAIL || "hello",
    fromName: process.env.LOOPS_FROM_NAME || "Pace",
    site: process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "",
    draftOnly: args.has("--draft-only"),
    noAssets: args.has("--no-assets"),
    noLogo: args.has("--no-logo"),
  }).catch((err) => {
    console.error("[loops:setup]", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
