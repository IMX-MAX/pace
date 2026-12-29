import type { Metadata } from "next";
import { savePreferences } from "@/app/actions/settings";
import { Appearance } from "@/components/settings/appearance";
import { SettingsForm } from "@/components/settings/settings-form";
import { isEmailPref, PREFS, readPrefs } from "@/content/preferences";
import { requireMember } from "@/server/session";

export const metadata: Metadata = { title: "Preferences · Settings", robots: { index: false } };

export default async function PreferenceSettings() {
  const { org } = await requireMember();
  const prefs = readPrefs(org.prefs);
  return (
    <>
    <Appearance />
    <SettingsForm action={savePreferences} title="Preferences" description="Turn off what your team doesn't use. Switching a feature off hides it; nothing is deleted.">
      <div className="field">
        <span className="field__label" id="tl-tax">Tax</span>
        <fieldset className="toggle-list" aria-labelledby="tl-tax">
          <label className="toggle-row">
            <span><span className="t-ui">Calculate tax in Pace</span><span className="t-caption muted">Turning it off takes tax off every quote that isn&apos;t approved yet. Turning it on adds it to drafts; quotes already sent keep the price your client saw. Approved quotes and bills never change.</span></span>
            <input type="checkbox" className="switch-input" name="taxEnabled" defaultChecked={org.taxEnabled} />
          </label>
        </fieldset>
      </div>
      {[
        { id: "tl-features", label: "Features", list: PREFS.filter((p) => !isEmailPref(p)) },
        { id: "tl-emails", label: "Emails", list: PREFS.filter(isEmailPref) },
      ].map((g) => (
        <div className="field" key={g.id}>
          <span className="field__label" id={g.id}>{g.label}</span>
          <fieldset className="toggle-list" aria-labelledby={g.id}>
            {g.list.map((p) => (
              <label key={p.key} className="toggle-row">
                <span><span className="t-ui">{p.label}</span><span className="t-caption muted">{p.hint}</span></span>
                <input type="checkbox" className="switch-input" name={p.key} defaultChecked={prefs[p.key]} />
              </label>
            ))}
          </fieldset>
        </div>
      ))}
    </SettingsForm>
    </>
  );
}
