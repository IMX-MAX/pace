import type { ReactNode } from "react";

const CHANGE: Record<string, [string, string]> = {
  approved: ["badge badge--good", "Approved"],
  pending: ["badge badge--wait", "Awaiting client"],
  declined: ["badge badge--outline", "Declined"],
  withdrawn: ["badge badge--outline", "Withdrawn"],
};

const QUOTE: Record<string, [string, string]> = {
  draft: ["badge badge--outline", "Draft"],
  sent: ["badge badge--outline", "Not opened"],
  viewed: ["badge badge--outline", "Viewed"],
  approved: ["badge badge--good", "Approved"],
  declined: ["badge badge--danger", "Declined"],
};

const Badge = ({ map, status }: { map: Record<string, [string, string]>; status: string }) => {
  const [cls, label] = map[status] ?? ["badge", status];
  return <span className={cls}>{label}</span>;
};

export const ChangeBadge = ({ status }: { status: string }) => <Badge map={CHANGE} status={status} />;
export const QuoteBadge = ({ status }: { status: string }) => <Badge map={QUOTE} status={status} />;

export function JobBadge({ waiting, status, late = false }: { waiting: number; status: string; late?: boolean }): ReactNode {
  if (status === "quoting") return <span className="badge badge--outline">Not started</span>;
  if (status === "complete") return <span className="badge badge--good">Complete</span>;
  if (status === "archived") return <span className="badge badge--outline">Archived</span>;
  if (waiting) return <span className="badge badge--wait">Waiting on client</span>;
  if (late) return <span className="badge badge--wait">Behind schedule</span>;
  return <span className="badge badge--good">On schedule</span>;
}
