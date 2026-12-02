/* Contractor back office: dashboard, projects, quotes, schedule, bills.
   Auth (Neon Auth) and the app shell land here next. */
export default function ContractorLayout({ children }: { children: React.ReactNode }) {
  return <div className="contractor-app">{children}</div>;
}
