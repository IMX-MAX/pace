/* Link previews and the feed need a public address, so a deployed build falls back to its own production domain. */
export function siteUrl() {
  const set = process.env.NEXT_PUBLIC_SITE_URL;
  const deployed = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (deployed && (!set || set.includes("localhost"))) return `https://${deployed}`;
  return set || "http://localhost:3000";
}
