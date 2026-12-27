import "server-only";

const API = "https://app.loops.so/api/v1";
const TIMEOUT_MS = 10_000;

export type LoopsPropValue = string | number | boolean;
export type LoopsMailingLists = Record<string, boolean>;
export type LoopsDataVariables = Record<string, string | number | undefined | null>;

/** Accounts made by our own test scripts. Mail to them would bounce and hurt the sending domain. */
const isTestAddress = (email: string) => /@pace-test\.dev$/.test(email);

export const loopsReady = () => Boolean(process.env.LOOPS_API_KEY?.trim());

/** Splits a full display name into Loops' firstName / lastName contact fields. */
export function splitName(name: string | null | undefined): { firstName?: string; lastName?: string } {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return {};
  const [firstName, ...rest] = parts;
  return rest.length ? { firstName, lastName: rest.join(" ") } : { firstName };
}

function compact<T extends Record<string, unknown>>(obj: T | undefined): Record<string, unknown> {
  if (!obj) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) out[k] = v;
  }
  return out;
}

function cleanDataVariables(vars: LoopsDataVariables | undefined): Record<string, string | number> {
  if (!vars) return {};
  const out: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (typeof v === "string" || (typeof v === "number" && Number.isFinite(v))) out[k] = v;
  }
  return out;
}

async function call(path: string, method: "POST" | "PUT", body: Record<string, unknown>, idempotencyKey?: string): Promise<boolean> {
  const key = process.env.LOOPS_API_KEY?.trim();
  if (!key) return false;
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        ...(idempotencyKey?.trim() ? { "Idempotency-Key": idempotencyKey.trim().slice(0, 100) } : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error("[loops]", method, path, res.status, (await res.text().catch(() => "")).slice(0, 500));
    return res.ok;
  } catch (err) {
    console.error("[loops]", method, path, err);
    return false;
  }
}

export type TransactionalInput = {
  transactionalId?: string;
  email: string;
  dataVariables?: LoopsDataVariables;
  /** Keep false for client portal and invite emails so recipients aren't added to the marketing audience. */
  addToAudience?: boolean;
  idempotencyKey?: string;
};

/** Sends a published Loops transactional template. Returns false (never throws) when unconfigured or rejected. */
export async function sendTransactional({ transactionalId, email, dataVariables, addToAudience = false, idempotencyKey }: TransactionalInput): Promise<boolean> {
  const id = transactionalId?.trim();
  const to = email?.trim().toLowerCase();
  if (!id || !to || isTestAddress(to)) return false;
  const vars = cleanDataVariables(dataVariables);
  return call(
    "/transactional",
    "POST",
    {
      transactionalId: id,
      email: to,
      addToAudience,
      ...(Object.keys(vars).length ? { dataVariables: vars } : {}),
    },
    idempotencyKey,
  );
}

export type UpsertContactInput = {
  email?: string;
  userId?: string;
  firstName?: string;
  lastName?: string;
  source?: string;
  userGroup?: string;
  /** Omit on routine updates so existing unsubscribes are preserved. */
  subscribed?: boolean;
  mailingLists?: LoopsMailingLists;
  properties?: Record<string, LoopsPropValue | undefined | null>;
};

/** Creates or updates a contact in Loops. Leaves `subscribed` unset unless explicitly provided. */
export async function upsertContact({ email, userId, firstName, lastName, source, userGroup, subscribed, mailingLists, properties }: UpsertContactInput): Promise<boolean> {
  const cleanEmail = email?.trim().toLowerCase() || undefined;
  const cleanUserId = userId?.trim() || undefined;
  if ((!cleanEmail && !cleanUserId) || (cleanEmail && isTestAddress(cleanEmail))) return false;
  const lists = mailingLists && Object.keys(mailingLists).length ? mailingLists : undefined;
  return call("/contacts/update", "PUT", {
    ...compact(properties),
    ...compact({
      email: cleanEmail,
      userId: cleanUserId,
      firstName: firstName?.trim() || undefined,
      lastName: lastName?.trim() || undefined,
      source,
      userGroup,
      subscribed,
    }),
    ...(lists ? { mailingLists: lists } : {}),
  });
}

export type SendEventInput = {
  email?: string;
  userId?: string;
  eventName: string;
  eventProperties?: Record<string, LoopsPropValue | undefined | null>;
  /** Flattened at the root of the REST body; omit `subscribed` to preserve opt-outs. */
  contactProperties?: Record<string, LoopsPropValue | undefined | null>;
  mailingLists?: LoopsMailingLists;
  idempotencyKey?: string;
};

/** Sends a Loops workflow event and optionally updates contact properties in the same request. */
export async function sendEvent({ email, userId, eventName, eventProperties, contactProperties, mailingLists, idempotencyKey }: SendEventInput): Promise<boolean> {
  const cleanEmail = email?.trim().toLowerCase() || undefined;
  const cleanUserId = userId?.trim() || undefined;
  const name = eventName?.trim();
  if ((!cleanEmail && !cleanUserId) || !name || (cleanEmail && isTestAddress(cleanEmail))) return false;
  const evtProps = compact(eventProperties);
  const lists = mailingLists && Object.keys(mailingLists).length ? mailingLists : undefined;
  return call(
    "/events/send",
    "POST",
    {
      ...compact(contactProperties),
      ...(cleanEmail ? { email: cleanEmail } : {}),
      ...(cleanUserId ? { userId: cleanUserId } : {}),
      eventName: name,
      ...(Object.keys(evtProps).length ? { eventProperties: evtProps } : {}),
      ...(lists ? { mailingLists: lists } : {}),
    },
    idempotencyKey,
  );
}

/** Deletes a contact in Loops. Loops rejects payloads containing both `userId` and `email`. */
export async function deleteContact(target: { userId: string } | { email: string }): Promise<boolean> {
  if ("userId" in target) {
    const userId = target.userId?.trim();
    if (!userId) return false;
    return call("/contacts/delete", "POST", { userId });
  }
  const email = target.email?.trim().toLowerCase();
  if (!email) return false;
  return call("/contacts/delete", "POST", { email });
}
