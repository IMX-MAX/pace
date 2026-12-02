import { IconEyeFilled, IconLockFilled, IconMailFilled } from "@tabler/icons-react";
import { PaceLogo } from "@/components/brand/pace-logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { loadPortal } from "@/server/queries/portal";
import { getMembership } from "@/server/session";
import { PortalBody } from "./portal-body";
import { ViewedPing } from "./portal-actions";

export async function PortalView({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await loadPortal(token);
  if (!p) return <LinkGone />;
  const viewer = await getMembership().catch(() => null);
  const preview = Boolean(viewer?.member) && viewer?.org?.id === p.project.organizationId;
  const initials = p.org.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <div className="client">
      {!preview && p.quote && ["sent", "viewed"].includes(p.quote.status) && <ViewedPing token={token} />}
      <div className="client__bar">
        <span className="client__mark">{initials}</span>
        <div style={{ minWidth: 0 }}>
          <div className="t-ui truncate">{p.org.name}</div>
          <div className="t-caption muted truncate">{[p.project.address, p.client && `for ${p.client.name}`].filter(Boolean).join(" · ")}</div>
        </div>
        <span className="spacer" />
        <ThemeToggle className="tpill" />
        {p.contractor?.email && (
          <a className="tpill" href={`mailto:${p.contractor.email}?subject=${encodeURIComponent(p.project.name)}`} style={{ textDecoration: "none" }}>
            <IconMailFilled className="ti" size={16} aria-hidden />Message {p.contractor.name.split(" ")[0]}
          </a>
        )}
      </div>
      <div className="client__page">
        {preview && (
          <div className="notice notice--brand"><IconEyeFilled className="ti" size={16} aria-hidden /><span>You&apos;re previewing what your client sees. Approvals here are disabled.</span></div>
        )}
        <PortalBody p={p} token={token} preview={preview} />
        <div className="row" style={{ justifyContent: "center", gap: 6, marginTop: 12, color: "var(--muted-foreground)" }}>
          <IconLockFilled className="ti" size={12} aria-hidden />
          <span className="t-caption">Shared record by</span>
          <span className="pace-lockup" style={{ color: "var(--foreground-soft)", height: 16 }}><PaceLogo /></span>
        </div>
      </div>
    </div>
  );
}

function LinkGone() {
  return (
    <div className="portal-gone">
      <div className="card auth-card" style={{ textAlign: "center", alignItems: "center" }}>
        <span className="pace-lockup"><PaceLogo /></span>
        <h1 className="t-title">This link doesn&apos;t work</h1>
        <p className="t-label muted" style={{ margin: 0 }}>It may have been mistyped or replaced. Ask your contractor to send it again.</p>
      </div>
    </div>
  );
}
