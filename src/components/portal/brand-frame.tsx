import type { CSSProperties, ReactNode } from "react";
import { type BrandStyle, readableOn } from "@/content/branding";

/** The root of a client link: carries the contractor's colours and style choices as CSS hooks. Also draws the settings preview. */
export function BrandClientFrame({ color, style, className = "", children }: { color: string | null; style: BrandStyle; className?: string; children: ReactNode }) {
  const header = style.brandHeaderColor || color || "#191918";
  const vars = {
    "--client-brand": color || undefined,
    "--client-on-brand": readableOn(color || "#ff391a"),
    "--client-header": header,
    "--client-on-header": readableOn(header),
  } as CSSProperties;
  return (
    <div
      className={`client ${className}`}
      style={vars}
      data-branded={color ? "" : undefined}
      data-header={style.brandHeader}
      data-tone={style.brandTone}
      data-corners={style.brandCorners}
      data-type={style.brandType}
      data-buttons={style.brandButtons}
    >
      {children}
    </div>
  );
}
