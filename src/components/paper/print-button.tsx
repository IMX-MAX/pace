"use client";

import Link from "next/link";
import { IconFileText, IconPrinter } from "@/lib/icons";

export const PrintButton = () => (
  <button type="button" className="btn btn--primary" onClick={() => window.print()}>
    <IconPrinter className="ti" size={16} aria-hidden />Print or save PDF
  </button>
);

/** Opens a document as paper, ready to print. */
export const PaperLink = ({ href, label, icon }: { href: string; label: string; icon?: boolean }) =>
  icon ? (
    <Link className="icon-btn" href={href} aria-label={label} title={label}><IconFileText className="ti" size={15} aria-hidden /></Link>
  ) : (
    <Link className="btn btn--outline btn--sm" href={href}><IconPrinter className="ti" size={14} aria-hidden />{label}</Link>
  );
