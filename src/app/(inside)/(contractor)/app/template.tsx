/** Restarts on navigation, so every contractor page makes its own entrance. The movement is in motion.css. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-pane">{children}</div>;
}
