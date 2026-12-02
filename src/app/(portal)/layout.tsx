/* Client portal: one no-account link per project, resolved by token. */
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return <div className="client-portal">{children}</div>;
}
