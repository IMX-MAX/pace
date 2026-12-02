import { auth } from "@/lib/auth/server";

type Middleware = ReturnType<typeof auth.middleware>;

export default function proxy(...args: Parameters<Middleware>) {
  return auth.middleware({ loginUrl: "/sign-in" })(...args);
}

export const config = { matcher: ["/app/:path*", "/onboarding/:path*"] };
