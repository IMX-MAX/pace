import { IconSettings } from "@tabler/icons-react";
import type { Metadata } from "next";
import { saveBranding, saveCompany } from "@/app/actions/settings";
import { Field } from "@/components/app/form-dialog";
import { Page, Topbar } from "@/components/app/topbar";
import { ColorField } from "@/components/settings/color-field";
import { LogoField } from "@/components/settings/logo-field";
import { SettingsForm } from "@/components/settings/settings-form";
import { TRADES } from "@/content/trades";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Settings", robots: { index: false } };

const SECTIONS = [
  { name: "portalShowTimeline", label: "Timeline", hint: "Phases and what's next" },
  { name: "portalShowPhotos", label: "Photos", hint: "Latest photos from site" },
  { name: "portalShowHistory", label: "Change history", hint: "Every change and when it was decided" },
  { name: "portalShowContact", label: "Contact card", hint: "Your phone, email and website" },
] as const;

export default async function SettingsPage() {
  const { org } = await requireMember();
  const initials = org.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const logo = org.logoType ? `/api/logo/${org.id}?v=${org.updatedAt.getTime()}` : null;

  return (
    <>
      <Topbar><span className="tpill"><IconSettings className="ti" size={16} aria-hidden />Settings</span></Topbar>
      <Page>
        <header className="dash-head rise"><div><h1 className="t-title" style={{ margin: 0 }}>Settings</h1><p>Your company details, branding and what clients see on their link.</p></div></header>
        <div className="settings-grid">
          <SettingsForm action={saveCompany} title="Company" description="Used on quotes, bills and the client link.">
            <Field label="Company name"><input className="input" name="name" defaultValue={org.name} required maxLength={80} /></Field>
            <div className="field-row">
              <Field label="Trade">
                <select className="input" name="trade" defaultValue={org.trade ?? ""}>
                  <option value="">Not set</option>
                  {TRADES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="City"><input className="input" name="city" defaultValue={org.city ?? ""} maxLength={80} /></Field>
            </div>
            <div className="field-row">
              <Field label="Phone"><input className="input" name="phone" type="tel" defaultValue={org.phone ?? ""} maxLength={40} /></Field>
              <Field label="Email for clients"><input className="input" name="email" type="email" defaultValue={org.email ?? ""} maxLength={120} /></Field>
            </div>
            <div className="field-row">
              <Field label="Website"><input className="input" name="website" defaultValue={org.website ?? ""} maxLength={120} placeholder="yourcompany.com" /></Field>
              <Field label="Default tax rate" hint="Copied to new quotes"><input className="input" name="taxRate" inputMode="decimal" defaultValue={(org.taxRateBps / 100).toString()} /></Field>
            </div>
          </SettingsForm>

          <SettingsForm action={saveBranding} title="Branding and client link" description="How your company looks to clients. Changes show on every job's link right away.">
            <Field label="Logo"><LogoField key={logo ?? "none"} current={logo} initials={initials} /></Field>
            <Field label="Brand color" hint="Used for accents on the client link"><ColorField defaultValue={org.brandColor} /></Field>
            <Field label="Welcome message" hint="Shown at the top of every client link">
              <textarea className="input" name="portalWelcome" rows={3} maxLength={400} defaultValue={org.portalWelcome ?? ""} placeholder="Thanks for choosing us. Everything about your job lives here: the quote, schedule, photos and any changes." />
            </Field>
            <fieldset className="toggle-list">
              <legend className="field__label">Show on the client link</legend>
              {SECTIONS.map((s) => (
                <label key={s.name} className="toggle-row">
                  <span><span className="t-ui">{s.label}</span><span className="t-caption muted">{s.hint}</span></span>
                  <input type="checkbox" className="switch-input" name={s.name} defaultChecked={org[s.name]} />
                </label>
              ))}
            </fieldset>
          </SettingsForm>
        </div>
      </Page>
    </>
  );
}
