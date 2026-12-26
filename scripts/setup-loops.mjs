// Provisions Pace's custom contact properties, artwork/screenshot assets, and branded
// transactional email templates in Loops.so via the REST + Content API.
// Usage: LOOPS_API_KEY=... [LOOPS_FROM_EMAIL=hello] [LOOPS_FROM_NAME=Pace] bun run loops:setup [--draft-only] [--no-assets] [--no-logo]

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const API = "https://app.loops.so/api/v1";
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

export const ASSETS = [
  {
    key: "PACE_LOGO",
    placeholder: "{{PACE_LOGO}}",
    file: "emails/assets/pace-signal.png",
    alt: "Pace",
    width: "104",
    align: "left",
    paddingBottom: "6",
    fallback: '<Paragraph fontSize="18" lineHeight="120" paddingBottom="6"><Strong textColor="#191918">Pace</Strong></Paragraph>',
  },
  {
    key: "BANNER_PACE_DARK",
    placeholder: "{{BANNER_PACE_DARK}}",
    file: "emails/assets/banner-pace-dark.png",
    alt: "Pace. Every job, on record.",
    width: "536",
    align: "center",
    paddingBottom: "18",
    fallback: '<Paragraph fontSize="18" lineHeight="120" paddingBottom="18"><Strong textColor="#191918">Pace</Strong></Paragraph>',
  },
  {
    key: "BANNER_PACE_LIGHT",
    placeholder: "{{BANNER_PACE_LIGHT}}",
    file: "emails/assets/banner-pace-light.png",
    alt: "Pace. Every job, on record.",
    width: "536",
    align: "center",
    paddingBottom: "18",
    fallback: '<Paragraph fontSize="18" lineHeight="120" paddingBottom="18"><Strong textColor="#191918">Pace</Strong></Paragraph>',
  },
  {
    key: "BANNER_PORTAL_STRIP",
    placeholder: "{{BANNER_PORTAL_STRIP}}",
    file: "emails/assets/banner-portal-strip.png",
    alt: "Shared project record by Pace",
    width: "536",
    align: "center",
    paddingBottom: "16",
    fallback: "",
  },
  {
    key: "SHOT_WORKSPACE",
    placeholder: "{{SHOT_WORKSPACE}}",
    file: "emails/assets/shot-workspace.png",
    alt: "Pace contractor workspace showing 18 Palmer Ave Kitchen",
    width: "536",
    align: "center",
    paddingBottom: "12",
    fallback: "",
  },
  {
    key: "SHOT_CLIENT_LINK",
    placeholder: "{{SHOT_CLIENT_LINK}}",
    file: "emails/assets/shot-client-link.png",
    alt: "Pace client link showing project progress and pending change order",
    width: "536",
    align: "center",
    paddingBottom: "12",
    fallback: "",
  },
];

const TEMPLATES = [
  {
    envVar: "LOOPS_TX_TEAM_INVITE_ID",
    name: "Pace: Team Invitation",
    file: "emails/team-invite.lmx",
    subject: "{data.subject}",
    previewText: "{data.inviterName} invited you to {data.orgName} on Pace",
    replyTo: true,
    useOrgFromName: false,
    fallbacks: {
      subject: "You're invited to Pace",
      inviterName: "A teammate",
      inviterEmail: "",
      replyTo: "",
      orgName: "your team",
      role: "member",
      roleLabel: "Team member",
      inviteUrl: "",
    },
  },
  {
    envVar: "LOOPS_TX_PORTAL_UPDATE_ID",
    name: "Pace: Client Portal Update",
    file: "emails/client-portal.lmx",
    subject: "{data.subject}",
    previewText: "{data.body}",
    replyTo: true,
    useOrgFromName: true,
    fallbacks: {
      kind: "portal_reminder",
      kindLabel: "PROJECT UPDATE",
      amountLabel: "Amount",
      dueLabel: "Due",
      subject: "Project update",
      heading: "New project update",
      body: "Open your private project link to see the latest update.",
      ctaLabel: "Open project link",
      portalUrl: "",
      orgName: "Your contractor",
      projectName: "your project",
      clientName: "there",
      clientFirst: "there",
      replyTo: "",
      amount: "",
      dueOn: "",
    },
  },
  {
    envVar: "LOOPS_TX_CONTRACTOR_ALERT_ID",
    name: "Pace: Client Activity Alert",
    file: "emails/contractor-alert.lmx",
    subject: "{data.subject}",
    previewText: "{data.title}",
    replyTo: false,
    useOrgFromName: false,
    fallbacks: {
      subject: "Client activity on Pace",
      contractorName: "there",
      contractorFirst: "there",
      orgName: "Your workspace",
      projectName: "your project",
      kind: "message",
      kindLabel: "PROJECT ACTIVITY",
      title: "Your client updated a job",
      appUrl: "",
    },
  },
  {
    envVar: "LOOPS_TX_DEMO_ALERT_ID",
    name: "Pace: Demo Request Alert",
    file: "emails/demo-alert.lmx",
    subject: "{data.subject}",
    previewText: "{data.company} · Crew: {data.crewSize}",
    replyTo: true,
    useOrgFromName: false,
    fallbacks: {
      subject: "New Pace demo request",
      name: "Someone",
      email: "",
      replyTo: "",
      company: "Not provided",
      crewSize: "Not provided",
      message: "",
    },
  },
];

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

async function uploadAsset(apiKey, asset, log, warn) {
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
  for (const asset of ASSETS) {
    urls[asset.key] = await uploadAsset(apiKey, asset, log, warn);
  }
  return urls;
}

export function renderTemplateLmx(rawLmx, assetUrls = {}) {
  let out = rawLmx;
  for (const asset of ASSETS) {
    if (!out.includes(asset.placeholder)) continue;
    const url = assetUrls[asset.key];
    const replacement = url
      ? `<Image src="${url}" alt="${asset.alt}" width="${asset.width}" align="${asset.align}" paddingBottom="${asset.paddingBottom}" />`
      : asset.fallback;
    out = out.split(asset.placeholder).join(replacement);
  }
  return out;
}

async function provisionTemplates(apiKey, { fromEmail, fromName, assetUrls, draftOnly }, log, warn) {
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

    const rawLmx = fs.readFileSync(path.join(ROOT, spec.file), "utf8");
    const lmx = renderTemplateLmx(rawLmx, assetUrls);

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

    ids[spec.envVar] = record.id;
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
  log = console.log,
  warn = console.warn,
} = {}) {
  const key = apiKey?.trim();
  if (!key) {
    throw new Error("LOOPS_API_KEY is required. Export it or add it to .env.local before running bun run loops:setup.");
  }
  const localPart = (fromEmail || "hello").trim().split("@")[0].trim() || "hello";
  const senderName = (fromName || "Pace").trim() || "Pace";
  const skipAssets = noAssets || noLogo;

  log("Setting up Loops.so for Pace...");
  await ensureProperties(key, log, warn);
  const assets = skipAssets ? {} : await uploadAllAssets(key, log, warn);
  const { ids, unpublished } = await provisionTemplates(key, { fromEmail: localPart, fromName: senderName, assetUrls: assets, draftOnly }, log, warn);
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

  const workflowKeys = ["BANNER_PACE_DARK", "SHOT_WORKSPACE", "SHOT_CLIENT_LINK"];
  if (workflowKeys.some((k) => assets[k])) {
    log("\n--- Uploaded asset URLs for workflow templates (emails/workflow-*.lmx) ---");
    for (const k of workflowKeys) {
      if (assets[k]) log(`${k}=${assets[k]}`);
    }
  }

  if (unpublished.length) {
    log("\nSaved as draft (not published yet):");
    for (const item of unpublished) log(`  - ${item}`);
  }
  log("\nRemember to redeploy Vercel after saving environment variables.");
  return { ids, unpublished, lists, assets, logoUrl: assets.PACE_LOGO ?? null };
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  loadEnvLocal();
  const args = new Set(process.argv.slice(2));
  setupLoops({
    apiKey: process.env.LOOPS_API_KEY,
    fromEmail: process.env.LOOPS_FROM_EMAIL || "hello",
    fromName: process.env.LOOPS_FROM_NAME || "Pace",
    draftOnly: args.has("--draft-only"),
    noAssets: args.has("--no-assets"),
    noLogo: args.has("--no-logo"),
  }).catch((err) => {
    console.error("[loops:setup]", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
