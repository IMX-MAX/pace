import { Words } from "@/components/site/words";

type SectionHeadProps = { step?: number; label: string; title: string; children?: React.ReactNode; center?: boolean };

export function SectionHead({ step, label, title, children, center }: SectionHeadProps) {
  return (
    <div className={`lsec__head${center ? " lsec__head--center" : ""}`}>
      <span className="chapter__step">
        {step ? <i>{String(step).padStart(2, "0")}</i> : null}
        {step ? " / " : null}
        {label}
      </span>
      <Words as="h2" text={title} />
      {children}
    </div>
  );
}
