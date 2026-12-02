"use client";

import { IconTrash } from "@tabler/icons-react";
import { deletePhase, setPhaseStatus, type PhaseStatus } from "@/app/actions/schedule";
import { withdrawChange } from "@/app/actions/changes";
import { withdrawDecision } from "@/app/actions/decisions";
import { deleteCost, deleteNote } from "@/app/actions/private";
import { deletePhoto } from "@/app/actions/photos";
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

export function NudgeButton({ token, first }: { token: string; first: string }) {
  const toast = useToast();
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      onClick={async () => {
        const url = `${window.location.origin}/p/${token}`;
        try {
          await navigator.clipboard.writeText(url);
          toast(`Link copied. Send it to ${first} as a reminder`);
        } catch {
          window.prompt("Copy the client link:", url);
        }
      }}
    >
      Nudge {first}
    </button>
  );
}
