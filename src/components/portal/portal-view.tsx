import { IconEyeFilled, IconLockFilled, IconMail, IconPhone, IconWorld } from "@/lib/icons";
import { DitherScene } from "@/components/art/dither-scene";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { loadPortal } from "@/server/queries/portal";
import { isCrew, viewingAs } from "@/server/session";
import { PortalBody } from "./portal-body";
import { ViewedPing } from "./portal-actions";
import { readPrefs } from "@/content/preferences";
import { LiveRefresh } from "@/components/shared/live-refresh";
import { PortalChat } from "./portal-chat";
import { BrandClientFrame } from "./brand-frame";
import { liveChannel } from "@/server/live-channel";
import { loadFiles, loadPageDraft } from "@/server/queries/project";
import { readPage } from "@/lib/client-page";
import { DraftRefresh } from "./draft-refresh";
import { readBrand } from "@/content/branding";

export async function PortalView({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ draft?: string }> }) {
  const [{ token }, { draft }] = await Promise.all([params, searchParams]);
  const p = await loadPortal(token);
  if (!p) return <LinkGone />;
  const viewer = await viewingAs().catch(() => null);
  const preview = Boolean(viewer?.member) && !isCrew(viewer) && viewer?.org?.id === p.project.organizationId;
  // Only the contractor's own team can look at a page they haven't published.
  const drafting = preview && draft === "1";
  const page = readPage(drafting ? ((await loadPageDraft(p.project.id)) ?? p.project.clientPage) : p.project.clientPage);
  const blockFiles = drafting ? await loadFiles(p.project.id, { sharedOnly: false }) : p.files;
  const initials = p.org.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const style = readBrand(p.org.prefs);
  const prefs = readPrefs(p.org.prefs);
  const channel = liveChannel(p.project.organizationId, p.project.id);
  const contractorFirst = p.contractor?.name.split(" ")[0] ?? p.org.name;
  const contacts = [
    p.org.phone && { href: `tel:${p.org.phone.replace(/[^\d+]/g, "")}`, label: p.org.phone, Icon: IconPhone },
    (p.org.email ?? p.contractor?.email) && { href: `mailto:${p.org.email ?? p.contractor?.email}`, label: p.org.email ?? p.contractor?.email ?? "", Icon: IconMail },
    p.org.website && { href: /^https?:\/\//i.test(p.org.website) ? p.org.website : `https://${p.org.website}`, label: p.org.website.replace(/^https?:\/\//i, ""), Icon: IconWorld },
  ].filter(Boolean) as { href: string; label: string; Icon: typeof IconPhone }[];

  return (
    <BrandClientFrame color={p.org.brandColor} style={style}>
      {prefs.liveUpdates && channel && <LiveRefresh channel={channel} version={p.version} />}
      {drafting && <DraftRefresh />}
      {!preview && p.quote?.status === "sent" && <ViewedPing token={token} />}
      <div className="client__bar">
        {p.org.logoType ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="client__logo logo--light" src={`/api/logo/${p.org.id}?v=${p.org.updatedAt.getTime()}`} alt="" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="client__logo logo--dark" src={`/api/logo/${p.org.id}?v=${p.org.updatedAt.getTime()}&mode=dark`} alt="" />
          </>
        ) : (
          <span className="client__mark">{initials}</span>
        )}
        <div style={{ minWidth: 0 }}>
          <div className="t-ui truncate">{p.org.name}</div>
          <div className="t-caption muted truncate">{[style.brandTagline || p.project.address, p.client && `for ${p.client.name}`].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="spacer" />
        {prefs.messages && <PortalChat token={token} items={p.thread} live={p.live} contractorFirst={contractorFirst} preview={preview} />}
      </div>
      <div className="client__page">
        {preview && !drafting && (
          <div className="notice notice--brand"><IconEyeFilled className="ti" size={16} aria-hidden /><span>You&apos;re previewing what your client sees. Approvals here are disabled.</span></div>
        )}
        {p.org.welcome && (
          <div className="client__welcome rise">
            <p>{p.org.welcome}</p>
            <span className="t-caption muted">{p.contractor?.name ?? p.org.name}</span>
          </div>
        )}
        <PortalBody p={{ ...p, page, blockFiles }} token={token} preview={preview} />
        {p.org.portalShowContact && contacts.length > 0 && (
          <div className="card client__contact">
            <span className="t-ui">{p.org.name}</span>
            <span className="spacer" />
            {contacts.map(({ href, label, Icon }) => (
              <a key={href} className="tpill" href={href} style={{ textDecoration: "none" }}><Icon className="ti" size={16} aria-hidden />{label}</a>
            ))}
          </div>
        )}
        <div className="row" style={{ justifyContent: "center", gap: 6, marginTop: 12, color: "var(--muted-foreground)" }}>
          <IconLockFilled className="ti" size={12} aria-hidden />
          <span className="t-caption">Shared record by</span>
          <span className="pace-lockup" style={{ color: "var(--foreground-soft)", height: 16 }}><PaceLogo /></span>
          <ThemeToggle />
        </div>
      </div>
    </BrandClientFrame>
  );
}

function LinkGone() {
  return (
    <div className="portal-gone">
      <div className="nf__art" aria-hidden><DitherScene scene="street" /></div>
      <div className="card auth-card" style={{ textAlign: "center", alignItems: "center" }}>
        <span className="pace-lockup"><PaceLogo /></span>
        <h1 className="t-title">This link doesn&apos;t work</h1>
        <p className="t-label muted" style={{ margin: 0 }}>It may have been mistyped or replaced. Ask your contractor to send it again.</p>
      </div>
    </div>
  );
}
