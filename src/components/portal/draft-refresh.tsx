"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export const DRAFT_SAVED = "pace:draft-saved";

/** Inside the page editor's preview: redraws when the editor says it saved, and scrolls to the block being worked on. */
export function DraftRefresh() {
  const router = useRouter();
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || (e.data as { type?: string } | null)?.type !== DRAFT_SAVED) return;
      router.refresh();
      const id = (e.data as { block?: string }).block;
      if (id) window.setTimeout(() => document.querySelector(`[data-block="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }), 700);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [router]);
  return null;
}
