import { IconHomeFilled, IconLockFilled } from "@tabler/icons-react";
import type { QuoteTemplate } from "@/content/quote-templates";
import { fmtDay } from "@/lib/dates";

type PreviewProps = { orgName: string; clientName: string; name: string; address: string; startsOn: string; finishesOn: string; template: QuoteTemplate };

/** A miniature of the client link, so the contractor sees what the homeowner will open. */
export function ClientPreview({ orgName, clientName, name, address, startsOn, finishesOn, template }: PreviewProps) {
  const first = clientName.trim().split(/\s+/)[0] || "Your client";
  return (
    <div className="card preview-card" aria-label="Client link preview">
      <div className="preview-card__bar">
        <span className="badge badge--outline"><IconLockFilled className="ti" size={11} aria-hidden />Private link · no account needed</span>
      </div>
      <div className="preview-card__body">
        <div className="row" style={{ gap: 10 }}>
          <span className="project__icon project__icon--mono"><IconHomeFilled className="ti" size={16} aria-hidden /></span>
          <div style={{ minWidth: 0 }}>
            <div className="t-caption muted truncate">{orgName}</div>
            <div className="t-heading truncate">{name.trim() || "Your job"}</div>
          </div>
        </div>
        <div className="t-label muted">{address.trim() || "Address"}</div>
        <div className="preview-card__facts">
          <div className="stat"><b>{startsOn ? fmtDay(startsOn) : "TBD"}</b><span>start</span></div>
          <div className="stat"><b>{finishesOn ? fmtDay(finishesOn) : "TBD"}</b><span>finish</span></div>
        </div>
        <div>
          <div className="insp-label">What&apos;s included</div>
          <div className="stack" style={{ gap: 4, marginTop: 6 }}>
            {template.sections.map((s) => (
              <div key={s.title} className="row t-label" style={{ gap: 8 }}>
                <span className="preview-card__tick" />
                <span className="truncate" style={{ flex: 1 }}>{s.title}</span>
                <span className="t-caption muted">{s.items.length ? `${s.items.length} line${s.items.length > 1 ? "s" : ""}` : "empty"}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="t-caption muted">Hi {first}, this link is yours for the whole job.</div>
      </div>
    </div>
  );
}
