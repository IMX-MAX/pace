/*
 * What a page may load and talk to. Pages behind a sign-in or a client link get a nonce: a one-time code made for each
 * visit, and only scripts that carry it run. Marketing pages are built ahead of time, so they can't have one. They show
 * nothing a customer typed, and moving from them into the app always loads a new page with the strict rules (see src/app).
 */

const dev = process.env.NODE_ENV === "development";

/** Where live messages stream from, when Neon Realtime is set up. */
function realtime() {
  try {
    const { host } = new URL(process.env.NEON_REALTIME_URL ?? "");
    return ` https://${host} wss://${host}`;
  } catch {
    return "";
  }
}

export function contentSecurityPolicy(nonce?: string) {
  // No 'strict-dynamic': it would let a script already on the page write new inline ones, and Pace never needs that.
  const scripts = nonce ? `'self' 'nonce-${nonce}'` : "'self' 'unsafe-inline'";
  return [
    "default-src 'self'",
    `script-src ${scripts}${dev ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    // Styles set on an element, like a progress bar's width, count as inline.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `connect-src 'self' data: blob:${nonce ? realtime() : ""}`,
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    // No other site may show Pace in a frame, where a client could be tricked into tapping Approve.
    "frame-ancestors 'self'",
  ].join("; ");
}
