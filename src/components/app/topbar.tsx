import type { ReactNode } from "react";

export function Topbar({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="topbar">
      {children}
      <span className="spacer" />
      {actions}
    </div>
  );
}

export function Page({ children }: { children: ReactNode }) {
  return (
    <div className="main__scroll">
      <div className="page">{children}</div>
    </div>
  );
}
