import Image from "next/image";

type PaceLogoProps = { className?: string; title?: string; markOnly?: boolean };

export function PaceLogo({ className = "pace-logo", title = "Pace", markOnly = false }: PaceLogoProps) {
  if (markOnly) {
    return (
      <Image
        className={`${className} pace-logo--mark`}
        src="/brand/mark-signal.svg"
        alt={title}
        width={28}
        height={29}
        unoptimized
      />
    );
  }

  return (
    <span className={`${className} pace-lockup-img`}>
      <Image className="pace-logo__light" src="/brand/pace-signal.svg" alt={title} width={112} height={33} unoptimized />
      <Image className="pace-logo__dark" src="/brand/pace-reverse.svg" alt="" width={112} height={33} unoptimized />
    </span>
  );
}
