import "server-only";

type Mail = { to: string | string[]; subject: string; html: string; text: string; replyTo?: string | null };

/** Sends through Resend when RESEND_API_KEY is set. Returns false (never throws) so callers can fall back to a copyable link. */
export async function sendEmail(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? "Pace <onboarding@resend.dev>",
        to: Array.isArray(mail.to) ? mail.to : [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        ...(mail.replyTo ? { reply_to: mail.replyTo } : {}),
      }),
    });
    if (!res.ok) console.error("[email] resend", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (err) {
    console.error("[email]", err);
    return false;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** One simple, branded layout for every Pace email. */
export function emailLayout({ heading, body, cta, href, from }: { heading: string; body: string; cta: string; href: string; from: string }) {
  const html = `<!doctype html><html><body style="margin:0;background:#f2f2ef;font-family:Helvetica Neue,Helvetica,Arial,sans-serif;color:#191918">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#fcfcfa;border-radius:8px;border:1px solid #d2d2cd" cellpadding="0" cellspacing="0"><tr><td style="padding:28px">
<div style="font-size:13px;color:#62625e;margin-bottom:12px">${esc(from)}</div>
<h1 style="font-size:26px;line-height:1.15;letter-spacing:-0.04em;font-weight:500;margin:0 0 12px">${esc(heading)}</h1>
<p style="font-size:15px;line-height:1.55;margin:0 0 22px;color:#454541">${esc(body)}</p>
<a href="${esc(href)}" style="display:inline-block;background:#ff391a;color:#191918;text-decoration:none;font-size:15px;font-weight:500;padding:13px 20px;border-radius:6px">${esc(cta)}</a>
<p style="font-size:12px;color:#62625e;margin:22px 0 0">Or paste this link into your browser:<br><span style="word-break:break-all">${esc(href)}</span></p>
</td></tr></table>
<div style="font-size:11px;color:#62625e;margin-top:14px">Sent with Pace</div>
</td></tr></table></body></html>`;
  return { html, text: `${heading}\n\n${body}\n\n${cta}: ${href}\n\n— ${from}` };
}

export function appOrigin(): string {
  const url = process.env.APP_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : null);
  return (url ?? "http://localhost:3000").replace(/\/$/, "");
}
