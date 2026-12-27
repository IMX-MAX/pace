/** A drawing on the front of a small stack of cards. */
export function StackArt({ children }: { children: React.ReactNode }) {
  return (
    <div className="stackart" aria-hidden>
      <i />
      <i />
      <div>{children}</div>
    </div>
  );
}
