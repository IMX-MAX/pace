"use client";

import { useEffect, useRef } from "react";
import { drawJobArt } from "@/app/actions/art";

/** Asks for a job's banner the first time its page is opened. Failing is quiet: the stand-in drawing stays. */
export function DrawArt({ projectId }: { projectId: string }) {
  const asked = useRef("");
  useEffect(() => {
    if (asked.current === projectId) return;
    asked.current = projectId;
    void drawJobArt(projectId).catch(() => {});
  }, [projectId]);
  return null;
}
