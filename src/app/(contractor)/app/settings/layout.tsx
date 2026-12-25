import { Page, Topbar } from "@/components/app/topbar";
import { SettingsCrumb, SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Topbar><SettingsCrumb /></Topbar>
      <Page>
        <div className="settings-shell">
          <SettingsNav />
          <div className="settings-body stack view-swap" style={{ gap: 16, minWidth: 0 }}>{children}</div>
        </div>
      </Page>
    </>
  );
}
