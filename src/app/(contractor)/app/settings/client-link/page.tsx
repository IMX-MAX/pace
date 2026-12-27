import type { Metadata } from "next";
import { saveClientLink } from "@/app/actions/settings";
import { Field } from "@/components/app/form-dialog";
import { SettingsForm } from "@/components/settings/settings-form";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Client link · Settings", robots: { index: false } };

const SECTIONS = [
  { name: "portalShowTimeline", label: "Timeline", hint: "Phases and what's next" },
  { name: "portalShowPhotos", label: "Photos", hint: "Latest photos from site" },
  { name: "portalShowHistory", label: "Change history", hint: "Every change and when it was decided" },
  { name: "portalShowContact", label: "Contact card", hint: "Your phone, email and website" },
] as const;

export default async function ClientLinkSettings() {
  const { org } = await requireMember();
  return (
    <SettingsForm action={saveClientLink} title="Client link" description="What clients see when they open their job's link.">
      <Field label="Welcome message" hint="Shown at the top of every client link">
        <textarea className="input" name="portalWelcome" rows={3} maxLength={400} defaultValue={org.portalWelcome ?? ""} placeholder="Thanks for choosing us. Everything about your job lives here: the quote, schedule, photos and any changes." />
      </Field>
      <Field label="Your terms" hint="Clients read these above the box where they sign a quote. They print on the quote too">
        <textarea className="input" name="terms" rows={6} maxLength={6000} defaultValue={org.terms ?? ""} placeholder="Your warranty, how late payments work, what happens if there's a delay…" />
      </Field>
      <div className="field">
        <span className="field__label" id="tl-show">Show on the client link</span>
        <fieldset className="toggle-list" aria-labelledby="tl-show">
          {SECTIONS.map((s) => (
            <label key={s.name} className="toggle-row">
              <span><span className="t-ui">{s.label}</span><span className="t-caption muted">{s.hint}</span></span>
              <input type="checkbox" className="switch-input" name={s.name} defaultChecked={org[s.name]} />
            </label>
          ))}
        </fieldset>
      </div>
    </SettingsForm>
  );
}
