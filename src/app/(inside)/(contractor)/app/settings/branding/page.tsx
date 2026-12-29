import type { Metadata } from "next";
import { saveBranding } from "@/app/actions/settings";
import { Field } from "@/components/app/form-dialog";
import { BrandStudio } from "@/components/settings/brand-studio";
import { LogoField } from "@/components/settings/logo-field";
import { SettingsForm } from "@/components/settings/settings-form";
import { readBrand } from "@/content/branding";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Branding · Settings", robots: { index: false } };

export default async function BrandingSettings() {
  const { org } = await requireMember();
  const initials = org.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const v = org.updatedAt.getTime();
  return (
    <SettingsForm action={saveBranding} title="Branding" description="Your logo, colours and style on every client link. Changes show on every client link right away.">
      <Field label="Logo for light mode"><LogoField current={org.logoType ? `/api/logo/${org.id}?v=${v}` : null} initials={initials} /></Field>
      <Field label="Logo for dark mode">
        <LogoField name="logoDark" dark current={org.logoDarkType ? `/api/logo/${org.id}?v=${v}&mode=dark` : null} initials={initials} hint="Optional. Used when the app or client link is in dark mode. Without one, the light logo is used." />
      </Field>
      <BrandStudio orgName={org.name} color={org.brandColor} style={readBrand(org.prefs)} />
    </SettingsForm>
  );
}
