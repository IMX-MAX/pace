/** Each contractor page rises in on navigation, as in the design guide. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="pane-rise page-pane">{children}</div>;
}
