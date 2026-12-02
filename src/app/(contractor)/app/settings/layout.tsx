import { Page, Topbar } from "@/components/app/topbar";
import { SettingsNav } from "@/components/settings/settings-nav";
import { IconSettings } from "@/lib/icons";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Topbar><span className="tpill"><IconSettings className="ti" size={16} aria-hidden />Settings</span></Topbar>
      <Page>
        <div className="settings-shell">
          <SettingsNav />
          <div className="settings-body stack view-swap" style={{ gap: 16, minWidth: 0 }}>{children}</div>
        </div>
      </Page>
    </>
  );
}
