import { SettingsNav } from "@/components/settings/settings-nav";

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="settings-shell">
      <SettingsNav />
      <div className="main__scroll">
        <div className="settings-body view-swap">{children}</div>
      </div>
    </div>
  );
}
