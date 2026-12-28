import { loadNotifications, loadOnTheClock, loadOrg } from "@/server/queries/cached";
import { cachedVersion } from "@/server/queries/live";
import { clientFirstName, type Job, jobLabel } from "@/server/queries/org";
import { readPrefs } from "@/content/preferences";
import { STATUS_LABEL } from "@/content/project-status";
import { aiReady } from "@/server/ai/mistral";
import { requireMember } from "@/server/session";
import { CommandPalette, type SearchItem } from "./command-palette";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { CrewShell } from "@/components/clock/crew-shell";
import { RunningPill } from "@/components/clock/running-pill";
import { liveChannel } from "@/server/live-channel";
import { MobileNav } from "./mobile-nav";
import { Assistant } from "./assistant/assistant";
import { QuickAdd } from "./quick-add";
import { ScrollEdge } from "./scroll-edge";
import { Sidebar } from "./sidebar";

export async function ContractorShell({ children }: { children: React.ReactNode }) {
  const { org, member } = await requireMember({ crew: true });
  const logo = org.logoType ? `/api/logo/${org.id}?v=${org.updatedAt.getTime()}` : null;
  const channel = liveChannel(org.id);
  // Read before anything else on the page, so it can only be older than what's shown, never newer.
  const version = await cachedVersion(org.id);
  if (member.role === "crew")
    return (
      <CrewShell orgName={org.name} logo={logo} userName={member.name} email={member.email}>
        {children}
        {channel && <LiveRefresh channel={channel} version={version} />}
      </CrewShell>
    );
  const prefs = readPrefs(org.prefs);
  const [jobs, bell, working] = await Promise.all([loadOrg(org.id), loadNotifications(org.id, member.id), loadOnTheClock(org.id)]);
  const mine = working.find((w) => w.memberId === member.id);
  const open = jobs.filter((j) => j.project.status !== "complete").map((j) => ({ id: j.project.id, label: jobLabel(j), first: clientFirstName(j) }));
  return (
    <div className="app pace">
      <Sidebar
        orgName={org.name}
        logo={logo}
        working={member.role === "member" ? 0 : working.length}
        clock={prefs.clock || Boolean(mine)}
        bell={bell}
        icons={Object.fromEntries(jobs.map((j) => [j.project.id, j.project.icon]))}
        colors={Object.fromEntries(jobs.map((j) => [j.project.id, j.project.color]))}
        userName={member.name}
        hideTabs={[...(prefs.photos ? [] : (["photos"] as const)), ...(prefs.messages ? [] : (["messages"] as const))]}
        email={member.email}
        openQuotes={jobs.filter((j) => j.quote && ["sent", "viewed"].includes(j.quote.status)).length}
        jobs={jobs.filter((j) => j.project.status !== "complete").map((j) => ({ id: j.project.id, label: jobLabel(j), name: j.project.name, status: j.project.status, token: j.project.clientLinkToken, waiting: j.waitingOnClient > 0 }))}
      />
      <main className="main">{children}</main>
      <ScrollEdge />
      {prefs.liveUpdates && channel && <LiveRefresh channel={channel} version={version} />}
      {mine && <RunningPill clock={mine} />}
      <MobileNav bell={bell} />
      <QuickAdd jobs={open} photos={prefs.photos} costs={prefs.costs} clock={prefs.clock && member.role !== "viewer" ? (mine ? "on" : "off") : null} />
      <Assistant jobs={open} connected={aiReady()} />
      <CommandPalette items={searchIndex(jobs)} />
    </div>
  );
}

/** Everything Ctrl/⌘+K can jump to, built from the jobs the shell already loaded. */
function searchIndex(jobs: Job[]): SearchItem[] {
  const out: SearchItem[] = [];
  const clients = new Set<string>();
  for (const j of jobs) {
    const href = `/app/projects/${j.project.id}`;
    out.push({ id: j.project.id, kind: "job", label: j.project.name, hint: [j.client?.name, j.project.address, STATUS_LABEL[j.project.status]].filter(Boolean).join(" · "), href });
    if (j.client && !clients.has(j.client.id)) {
      clients.add(j.client.id);
      out.push({ id: j.client.id, kind: "client", label: j.client.name, hint: [j.client.email, j.client.phone].filter(Boolean).join(" · ") || j.project.name, href: `/app/clients/${j.client.id}` });
    }
    if (j.quote) out.push({ id: j.quote.id, kind: "quote", label: `${j.quote.number} · ${j.project.name}`, hint: j.quote.status, href: `${href}/quote` });
    for (const c of j.changes) out.push({ id: c.id, kind: "change", label: `CO-${c.number} · ${c.title}`, hint: `${j.project.name} · ${c.status}`, href: `${href}?tab=changes` });
  }
  return out;
}
