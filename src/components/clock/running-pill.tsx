"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { todayString } from "@/lib/dates";
import { fmtClock, forgotten, workedSeconds } from "@/lib/hours";
import type { Running } from "@/server/queries/time";
import { useNow } from "./use-now";

/** Your own running clock, always in reach. Hidden on the page that already shows it. */
export function RunningPill({ clock }: { clock: Running }) {
  const now = useNow();
  if (usePathname() === "/app/hours") return null;
  const left = now !== null && forgotten(clock.startedAt, todayString(), now);
  return (
    <Link href="/app/hours" className="onclock" data-state={left ? "late" : clock.breakStartedAt ? "break" : "on"}>
      <span className="onclock__dot" aria-hidden />
      <span className="onclock__job truncate">{left ? "Forgot to stop?" : clock.breakStartedAt ? "On a break" : clock.job}</span>
      {!left && <b>{now === null ? "" : fmtClock(workedSeconds(clock, now))}</b>}
    </Link>
  );
}
