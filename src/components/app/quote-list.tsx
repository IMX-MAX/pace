"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo } from "react";
import { type SetQuoteStatus, setQuoteStatus } from "@/app/actions/quotes";
import type { ConfirmOptions } from "@/components/ui/confirm-dialog";
import type { MenuAction, MenuEntry } from "@/components/ui/context-menu";
import { EmptyArt } from "@/components/art/empty-art";
import { useToast } from "@/components/ui/toast";
import { useRunAction } from "@/components/ui/use-run-action";
import { copyText } from "@/lib/clipboard";
import { IconArrowRight, IconFileDollar, IconLink, IconPlus } from "@/lib/icons";
import { type Choice, type Column, DataGrid } from "./grid/data-grid";

export type QuoteRow = { id: string; jobId: string; token: string; job: string; number: string; client: string; status: string; sent: string | null; opened: string | null; approved: string | null; total: number };

const STATUS: Choice[] = [
  { value: "viewed", label: "Viewed", tone: "go" },
  { value: "sent", label: "Not opened", tone: "wait" },
  { value: "draft", label: "Draft", tone: "plain" },
  { value: "approved", label: "Approved", tone: "good" },
  { value: "declined", label: "Declined", tone: "bad" },
];

const columns = (pick: (q: QuoteRow) => MenuEntry[]): Column<QuoteRow>[] => [
  { key: "job", label: "Job", type: "text", width: 270, value: (q) => q.job, note: (q) => q.number },
  { key: "client", label: "Client", type: "text", width: 180, value: (q) => q.client },
  { key: "status", label: "Status", type: "choice", width: 160, value: (q) => q.status, choices: STATUS, pick },
  { key: "total", label: "Total", type: "money", width: 150, value: (q) => q.total },
  { key: "sent", label: "Sent", type: "date", width: 120, value: (q) => q.sent },
  { key: "opened", label: "Opened", type: "date", width: 120, value: (q) => q.opened },
  { key: "approved", label: "Approved", type: "date", width: 130, value: (q) => q.approved },
  { key: "number", label: "Number", type: "text", width: 120, value: (q) => q.number, hidden: true },
];

/** An approved quote is settled, so it opens the job; any other opens the editor. */
const open = (q: QuoteRow) => (q.status === "approved" ? `/app/projects/${q.jobId}` : `/app/projects/${q.jobId}/quote`);

export function QuoteList({ quotes }: { quotes: QuoteRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const run = useRunAction();
  const cols = useMemo(() => {
    const first = (q: QuoteRow) => q.client.split(" ")[0] || "The client";
    const set = (q: QuoteRow, status: SetQuoteStatus, label: string, confirm?: ConfirmOptions): MenuAction => {
      const now = q.status === status || (status === "sent" && q.status === "viewed");
      return { label, disabled: now, hint: now ? "Current" : undefined, onSelect: () => run(() => setQuoteStatus(q.id, status), { confirm }) };
    };
    return columns((q) => [
      { group: `${q.number} · ${q.job}` },
      set(q, "draft", "Draft", { title: `Take ${q.number} back to a draft?`, body: `${first(q)} won't see it on their link until you send it again.`, confirmLabel: "Back to draft" }),
      set(q, "sent", "Sent", q.status === "draft" ? { title: `Send ${q.number}?`, body: `${first(q)} can open and approve it from their link right away.`, confirmLabel: "Send quote" } : undefined),
      set(q, "approved", "Approved", { title: `Mark ${q.number} approved?`, body: `Use this when ${first(q)} said yes in person or by phone. It locks the price, starts the job, and shows as approved on their link.`, confirmLabel: "Mark approved" }),
      set(q, "declined", "Declined"),
    ]);
  }, [run]);
  const menu = (q: QuoteRow): MenuEntry[] => [
    { group: `${q.number} · ${q.job}` },
    { label: "Open quote", icon: IconFileDollar, onSelect: () => router.push(`/app/projects/${q.jobId}/quote`) },
    { label: "Open job", icon: IconArrowRight, onSelect: () => router.push(`/app/projects/${q.jobId}`) },
    { label: "Copy client link", icon: IconLink, onSelect: async () => toast((await copyText(`${location.origin}/p/${q.token}`)) ? "Link copied" : "Couldn't copy") },
  ];
  return (
    <DataGrid
      id="quotes"
      icon={IconFileDollar}
      title="Quotes"
      lead={{ scene: "street", info: "Every job starts with one. Drafts save as you type." }}
      noun={["quote", "quotes"]}
      rows={quotes}
      rowId={(q) => q.id}
      columns={cols}
      href={open}
      groupBy="status"
      menu={menu}
      bulk={(sel) => [
        {
          label: sel.length > 1 ? `Copy ${sel.length} client links` : "Copy client link",
          icon: IconLink,
          onSelect: async () => toast((await copyText(sel.map((q) => `${q.job}: ${location.origin}/p/${q.token}`).join("\n"))) ? "Copied" : "Couldn't copy"),
        },
      ]}
      action={<Link className="btn btn--primary btn--sm work__go" href="/app/projects/new"><IconPlus className="ti" size={15} aria-hidden /><span>New job</span></Link>}
      empty={<><EmptyArt scene="street" /><p>No quotes yet. Create a job to start one.</p><Link className="btn btn--primary" href="/app/projects/new">New job</Link></>}
    />
  );
}
