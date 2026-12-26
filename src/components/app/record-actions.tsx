"use client";

import { useTransition } from "react";
import { copyText } from "@/lib/clipboard";
import { IconAlertCircleFilled, IconTrash } from "@/lib/icons";
import { deletePhase, setPhaseStatus, type PhaseStatus } from "@/app/actions/schedule";
import { withdrawChange } from "@/app/actions/changes";
import { withdrawDecision } from "@/app/actions/decisions";
import { deleteCost, deleteNote } from "@/app/actions/private";
import { deletePhoto } from "@/app/actions/photos";
import { emailClientLink } from "@/app/actions/projects";
import { useToast } from "@/components/ui/toast";
import { ActionButton } from "./action-button";

const NEXT_STEP: Record<PhaseStatus, { to: PhaseStatus; label: string } | null> = {
  todo: { to: "next", label: "Mark next" },
  next: { to: "active", label: "Start" },
  active: { to: "done", label: "Finish" },
  done: null,
};

export function PhaseActions({ id, status }: { id: string; status: PhaseStatus }) {
  const step = NEXT_STEP[status];
  return (
    <span className="row-actions">
      {step && <ActionButton run={() => setPhaseStatus(id, step.to)} className="btn btn--ghost btn--xs" pendingLabel="…">{step.label}</ActionButton>}
      <ActionButton run={() => deletePhase(id)} className="btn btn--ghost btn--xs" confirm={{ title: "Remove this phase?", body: "It comes off the schedule for you and your client.", confirmLabel: "Remove", tone: "danger" }} label="Remove phase">
        <IconTrash className="ti" size={12} aria-hidden />
      </ActionButton>
    </span>
  );
}

export const WithdrawChange = ({ id }: { id: string }) => (
  <ActionButton run={() => withdrawChange(id)} className="btn btn--ghost btn--sm" confirm={{ title: "Withdraw this change?", body: "The client won't be able to approve it.", confirmLabel: "Withdraw", tone: "danger" }} success="Change withdrawn">Withdraw</ActionButton>
);

export const WithdrawDecision = ({ id }: { id: string }) => (
  <ActionButton run={() => withdrawDecision(id)} className="btn btn--ghost btn--sm" confirm={{ title: "Withdraw this question?", body: "Your client won't see it anymore.", confirmLabel: "Withdraw", tone: "danger" }} success="Question withdrawn">Withdraw</ActionButton>
);

const Trash = ({ run, what }: { run: () => ReturnType<typeof deleteCost>; what: string }) => (
  <ActionButton run={run} className="icon-btn" confirm={{ title: `Delete this ${what}?`, body: "This can't be undone.", confirmLabel: "Delete", tone: "danger" }} label={`Delete ${what}`} success={`${what[0].toUpperCase()}${what.slice(1)} deleted`}>
    <IconTrash className="ti" size={14} aria-hidden />
  </ActionButton>
);

export const DeleteCost = ({ id }: { id: string }) => <Trash run={() => deleteCost(id)} what="cost" />;
export const DeleteNote = ({ id }: { id: string }) => <Trash run={() => deleteNote(id)} what="note" />;
export const DeletePhoto = ({ id }: { id: string }) => <Trash run={() => deletePhoto(id)} what="photo" />;

export function NudgeButton({ projectId, token, first, reason = "quote" }: { projectId: string; token: string; first: string; reason?: "quote" | "change" | "link" }) {
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      disabled={pending}
      aria-busy={pending}
      onClick={() =>
        start(async () => {
          try {
            const r = await emailClientLink(projectId, reason);
            if (!r.ok) {
              toast(r.error, <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
              return;
            }
            if (!r.data.emailed) {
              const copied = await copyText(`${window.location.origin}/p/${token}`);
              toast(copied ? (r.message ?? `Link copied. Send it to ${first} as a reminder`) : "Couldn't copy. Open Preview and copy the address bar.");
              return;
            }
            toast(r.message ?? `Reminder emailed to ${first}`);
          } catch {
            toast("We couldn't reach Pace. Check your connection and try again.", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
          }
        })
      }
    >
      {pending ? "Sending…" : `Nudge ${first}`}
    </button>
  );
}
