import { sendAccountEmail } from "@/server/email";
import { type AuthEvent, readAuthEvent } from "@/server/neon-webhook";

const minutesLeft = (at?: string) => String(Math.max(1, Math.round((Date.parse(at ?? "") - Date.now()) / 60_000) || 10));

function deliver(event: AuthEvent) {
  const to = event.user?.email;
  const d = event.event_data;
  if (!to || !d) return null;
  if (event.event_type === "send.otp" && d.otp_code && d.delivery_preference !== "sms")
    return sendAccountEmail("confirm_email", to, { code: d.otp_code.replace(/^(\d{3})(\d{3})$/, "$1 $2"), minutes: minutesLeft(d.expires_at) }, event.event_id);
  if (event.event_type === "send.magic_link" && d.link_type === "forget-password" && d.link_url)
    return sendAccountEmail("reset_password", to, { resetUrl: d.link_url, minutes: minutesLeft(d.expires_at) }, event.event_id);
  return null;
}

/** Neon hands over sign-in emails here so they go out in Pace's design. Off until it's turned on in Neon (docs/loops.md). */
export async function POST(req: Request) {
  const event = await readAuthEvent(await req.text(), req.headers).catch((error: unknown) => {
    console.error("[neon-auth] couldn't check the signature", error);
    return null;
  });
  if (!event) return new Response("Not allowed.", { status: 401 });
  const sending = deliver(event);
  if (!sending) {
    console.error("[neon-auth] no email for", event.event_type, event.event_data?.link_type ?? event.event_data?.otp_type);
    return new Response("No email for that.", { status: 422 });
  }
  // A 502 makes Neon try again. The event id keeps a retry from sending twice.
  return new Response(null, { status: (await sending) ? 200 : 502 });
}
