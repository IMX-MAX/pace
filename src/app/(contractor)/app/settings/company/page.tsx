import type { Metadata } from "next";
import { saveCompany } from "@/app/actions/settings";
import { Field } from "@/components/app/form-dialog";
import { SettingsForm } from "@/components/settings/settings-form";
import { Select } from "@/components/ui/select";
import { TRADES } from "@/content/trades";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Company · Settings", robots: { index: false } };

export default async function CompanySettings() {
  const { org } = await requireMember();
  return (
    <SettingsForm action={saveCompany} title="Company" description="Used on quotes, bills and the client link.">
      <Field label="Company name"><input className="input" name="name" defaultValue={org.name} required maxLength={80} /></Field>
      <div className="field-row">
        <Field label="Trade"><Select name="trade" defaultValue={org.trade ?? ""} aria-label="Trade" options={[{ value: "", label: "Not set" }, ...TRADES.map((t) => ({ value: t, label: t }))]} /></Field>
        <Field label="City"><input className="input" name="city" defaultValue={org.city ?? ""} maxLength={80} /></Field>
      </div>
      <div className="field-row">
        <Field label="Phone"><input className="input" name="phone" type="tel" defaultValue={org.phone ?? ""} maxLength={40} /></Field>
        <Field label="Email for clients"><input className="input" name="email" type="email" defaultValue={org.email ?? ""} maxLength={120} /></Field>
      </div>
      <div className="field-row">
        <Field label="Website"><input className="input" name="website" defaultValue={org.website ?? ""} maxLength={120} placeholder="yourcompany.com" /></Field>
        <Field label="Default tax rate" hint={org.taxEnabled ? "Copied to new quotes" : "Tax is off in Preferences"}><input className="input" name="taxRate" inputMode="decimal" defaultValue={(org.taxRateBps / 100).toString()} /></Field>
      </div>
    </SettingsForm>
  );
}
