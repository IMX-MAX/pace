import { type NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";
import { contentSecurityPolicy } from "@/lib/csp";

const NEEDS_SIGN_IN = /^\/(app|onboarding)(\/|$)/;

/** Every page in src/app/(inside): signed-out visitors are sent to sign in, and scripts need this visit's nonce to run. */
export default async function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.getRandomValues(new Uint8Array(16))).toString("base64");
  const policy = contentSecurityPolicy(nonce);
  // Next reads the nonce from here and puts it on its own scripts.
  request.headers.set("Content-Security-Policy", policy);
  request.headers.set("x-nonce", nonce);
  const response = NEEDS_SIGN_IN.test(request.nextUrl.pathname)
    ? await auth.middleware({ loginUrl: "/sign-in" })(request)
    : NextResponse.next({ request: { headers: request.headers } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

/* The pages in src/app/(inside). next.config.ts leaves the same ones out of the policy for marketing pages. */
export const config = {
  matcher: ["/app/:path*", "/onboarding/:path*", "/p/:path*", "/invite/:path*", "/sign-in", "/sign-up", "/forgot-password", "/reset-password"],
};
