import { ProfileMenu } from "@/components/app/profile-menu";
import { PaceLogo } from "@/components/brand/pace-logo";

/** The whole app for someone who only clocks in: their hours, and a way to sign out. */
export function CrewShell({ orgName, logo, userName, email, children }: { orgName: string; logo: string | null; userName: string; email: string; children: React.ReactNode }) {
  return (
    <div className="app pace crew">
      <header className="crew__bar">
        {logo ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt={orgName} className="org-logo logo--light" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${logo}&mode=dark`} alt="" className="org-logo logo--dark" />
          </>
        ) : <span className="pace-lockup"><PaceLogo /></span>}
        <span className="spacer" />
        <ProfileMenu userName={userName} orgName={orgName} email={email} crew />
      </header>
      <main className="main">{children}</main>
    </div>
  );
}
