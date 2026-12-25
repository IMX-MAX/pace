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

/** `lead` sits above the page column and spans the whole main area. */
export function Page({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <div className="main__scroll">
      {lead}
      <div className="page">{children}</div>
    </div>
  );
}
