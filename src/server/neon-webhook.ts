import "server-only";
import { createPublicKey, type JsonWebKey, verify } from "node:crypto";

type Jwk = JsonWebKey & { kid?: string };
let keys: Jwk[] = [];
let asked = 0;

async function keyFor(kid: string) {
  const find = () => keys.find((k) => k.kid === kid);
  // Keys change rarely, and a made-up key id shouldn't make us fetch every time.
  if (!find() && Date.now() - asked > 30_000) {
    asked = Date.now();
    const res = await fetch(`${process.env.NEON_AUTH_BASE_URL}/.well-known/jwks.json`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) keys = ((await res.json()) as { keys?: Jwk[] }).keys ?? [];
    else asked = 0;
  }
  return find();
}

export type AuthEvent = {
  event_id: string;
  event_type: string;
  user?: { id?: string; email?: string; name?: string };
  event_data?: { otp_code?: string; otp_type?: string; delivery_preference?: string; link_type?: string; link_url?: string; expires_at?: string };
};

/** Reads an event only if Neon signed it within the last five minutes. Null for anything else. */
export async function readAuthEvent(raw: string, h: Headers): Promise<AuthEvent | null> {
  const set = h.get("neon-better-auth-signature") ? "neon-better-auth-" : "x-neon-";
  const signature = h.get(`${set}signature`);
  const kid = h.get(`${set}signature-kid`);
  const timestamp = h.get(`${set}timestamp`);
  if (!signature || !kid || !timestamp || !(Math.abs(Date.now() - Number(timestamp)) < 5 * 60_000)) return null;
  const [head, middle, sig] = signature.split(".");
  if (!head || middle !== "" || !sig) return null;
  const jwk = await keyFor(kid);
  if (!jwk) return null;
  const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64url");
  const good = verify(null, Buffer.from(`${head}.${b64(`${timestamp}.${b64(raw)}`)}`), createPublicKey({ key: jwk, format: "jwk" }), Buffer.from(sig, "base64url"));
  return good ? (JSON.parse(raw) as AuthEvent) : null;
}
