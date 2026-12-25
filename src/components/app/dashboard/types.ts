import type { MenuJob } from "../job-menu";

export type WaitingItem = { id: string; title: string; detail: string; since: string };

export type JobCard = MenuJob & {
  client: string;
  clientFirst: string;
  icon: string | null;
  color?: string | null;
  address: string | null;
  dates: string | null;
  now: string;
  next: string;
  progress: number;
  late?: boolean;
  waiting: WaitingItem[];
  agreed: number;
  quote: { status: string; total: number } | null;
  phases: { id: string; name: string; status: string }[];
};
