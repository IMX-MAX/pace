import Link from "next/link";
import { PaceLogo } from "@/components/brand/pace-logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth-shell pace">
      <div className="stack" style={{ gap: 20, alignItems: "center", width: "100%" }}>
        <Link href="/" className="pace-lockup" aria-label="Pace home">
          <PaceLogo />
        </Link>
        {children}
      </div>
    </div>
  );
}
