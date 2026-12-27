import { fmtStampLong } from "@/lib/dates";
import { PAD, smooth } from "@/lib/signature";

/** A signature as it was drawn, or the typed name in a handwritten style. */
export function SignatureInk({ path, name }: { path: string | null; name: string }) {
  if (!path) return <span className="ink ink--typed">{name}</span>;
  return (
    <svg className="ink" viewBox={`0 0 ${PAD.width} ${PAD.height}`} role="img" aria-label={`${name}'s signature`}>
      <path d={smooth(path)} />
    </svg>
  );
}

export type Mark = { signerName: string; path: string | null; signedAt: Date };

/** Who signed and when, under anything that was approved with a signature. */
export function SignatureMark({ mark }: { mark: Mark }) {
  return (
    <div className="signed">
      <SignatureInk path={mark.path} name={mark.signerName} />
      <div className="signed__by">
        <b>{mark.signerName}</b>
        <span className="t-caption muted">Signed {fmtStampLong(mark.signedAt)}</span>
      </div>
    </div>
  );
}
