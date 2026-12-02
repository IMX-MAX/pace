import type { Metadata } from "next";
import { savePreferences } from "@/app/actions/settings";
import { SettingsForm } from "@/components/settings/settings-form";
import { PREFS, readPrefs } from "@/content/preferences";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Preferences · Settings", robots: { index: false } };

export default async function PreferenceSettings() {
  const { org } = await requireMember();
  const prefs = readPrefs(org.prefs);
  return (
    <SettingsForm action={savePreferences} title="Preferences" description="Turn off what your team doesn't use. Switching a feature off hides it; nothing is deleted.">
      <fieldset className="toggle-list">
        <legend className="field__label">Tax</legend>
        <label className="toggle-row">
          <span><span className="t-ui">Calculate tax in Pace</span><span className="t-caption muted">Off if you handle tax outside the app. Quotes that aren&apos;t approved yet drop their tax line; approved quotes and bills keep theirs.</span></span>
          <input type="checkbox" className="switch-input" name="taxEnabled" defaultChecked={org.taxEnabled} />
        </label>
      </fieldset>
      <fieldset className="toggle-list">
        <legend className="field__label">Features</legend>
        {PREFS.map((p) => (
          <label key={p.key} className="toggle-row">
            <span><span className="t-ui">{p.label}</span><span className="t-caption muted">{p.hint}</span></span>
            <input type="checkbox" className="switch-input" name={p.key} defaultChecked={prefs[p.key]} />
          </label>
        ))}
      </fieldset>
    </SettingsForm>
  );
}
