"use client";

import { IconCheck, IconX } from "@tabler/icons-react";
import { useEffect, useState, useTransition } from "react";
import { answerDecision, approveQuote, decideChange, markQuoteViewed } from "@/app/actions/portal";
import { ActionButton } from "@/components/app/action-button";
import { useToast } from "@/components/ui/toast";

export function ChangeButtons({ token, id, newTotal }: { token: string; id: string; newTotal: string }) {
  return (
    <>
      <ActionButton run={() => decideChange(token, id, "declined")} className="btn btn--outline" confirm={{ title: "Decline this change?", body: "Your contractor will see that you said no.", confirmLabel: "Decline", tone: "danger" }} success="Change declined. Your contractor has been told">
        <IconX className="ti" size={16} aria-hidden />Decline
      </ActionButton>
      <ActionButton run={() => decideChange(token, id, "approved")} className="btn btn--good" pendingLabel="Approving…" success={`Approved. Your total is now ${newTotal}`}>
        <IconCheck className="ti" size={16} aria-hidden />Approve
      </ActionButton>
    </>
  );
}

export function ApproveQuoteButton({ token, quoteId, total }: { token: string; quoteId: string; total: string }) {
  return (
    <ActionButton run={() => approveQuote(token, quoteId)} className="btn btn--good" pendingLabel="Approving…" confirm={{ title: `Approve this quote for ${total}?`, body: "Your contractor will schedule the work. After this, the total only changes through changes you approve.", confirmLabel: "Approve quote", tone: "good" }} success="Quote approved. Your contractor will schedule the work">
      <IconCheck className="ti" size={16} aria-hidden />Approve quote
    </ActionButton>
  );
}

const SWATCH = /^#[0-9a-f]{3,8}$/i;

export function ChoiceButtons({ token, id, options }: { token: string; id: string; options: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();

  function pick(choice: string) {
    setPicked(choice);
    start(async () => {
      try {
        const r = await answerDecision(token, id, choice);
        if (r.ok) toast(`Saved: ${choice}`);
        else {
          setPicked(null);
          toast(r.error);
        }
      } catch {
        setPicked(null);
        toast("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  return (
    <div className="choice" role="radiogroup">
      {options.map((o) => {
        const [label, color] = o.split("|");
        return (
          <button key={o} type="button" role="radio" aria-checked={picked === o} disabled={pending} onClick={() => pick(o)}>
            {color && SWATCH.test(color) && <i style={{ background: color }} />}
            {label}
          </button>
        );
      })}
    </div>
  );
}

/** Tells the contractor the quote was opened, once per page load. */
export function ViewedPing({ token }: { token: string }) {
  useEffect(() => {
    markQuoteViewed(token).catch(() => {});
  }, [token]);
  return null;
}
