import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";

type NeonAuth = ReturnType<typeof createNeonAuth>;

/**
 * How long a signed-in browser is trusted before Neon is asked again, in seconds. The default of 5 minutes is as long as the
 * database takes to fall asleep, so one open tab kept it awake. Who's on the team is checked separately, on every click.
 */
const SESSION_CHECK = 30 * 60;

let instance: NeonAuth | undefined;

// Created on first use so `next build` doesn't need the auth env vars.
function getAuth(): NeonAuth {
  if (instance) return instance;
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  const secret = process.env.NEON_AUTH_COOKIE_SECRET;
  if (!baseUrl || !secret) throw new Error("NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET must be set.");
  instance = createNeonAuth({ baseUrl, cookies: { secret, sessionDataTtl: SESSION_CHECK } });
  return instance;
}

export const auth = new Proxy({} as NeonAuth, {
  get(_, key) {
    const real = getAuth();
    const value = Reflect.get(real, key);
    return typeof value === "function" ? value.bind(real) : value;
  },
});
