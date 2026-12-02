"use client";

import { IconLink } from "@tabler/icons-react";
import { useToast } from "@/components/ui/toast";

type CopyLinkProps = { token: string; className?: string; label?: string; toastText?: string; showIcon?: boolean };

export function clientLinkUrl(token: string) {
  return `${window.location.origin}/p/${token}`;
}

export function CopyLink({ token, className = "tpill", label = "Copy client link", toastText = "Client link copied. No account needed", showIcon = true }: CopyLinkProps) {
  const toast = useToast();

  async function copy() {
    try {
      await navigator.clipboard.writeText(clientLinkUrl(token));
      toast(toastText);
    } catch {
      window.prompt("Copy the client link:", clientLinkUrl(token));
    }
  }

  return (
    <button type="button" className={className} onClick={copy}>
      {showIcon && <IconLink className="ti" size={16} aria-hidden />}
      {label}
    </button>
  );
}
