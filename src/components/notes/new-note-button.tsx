"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { createNote } from "@/app/actions/notes";
import { useToast } from "@/components/ui/toast";
import { IconAlertCircleFilled, IconNote } from "@/lib/icons";

export function NewNoteButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await createNote(projectId).catch(() => null);
          if (!r?.ok) return toast(r && !r.ok ? r.error : "Couldn't start a note", <IconAlertCircleFilled className="ti toast__err" size={16} aria-hidden />);
          router.push(`/app/projects/${projectId}/notes/${r.data.id}`);
        })
      }
    >
      <IconNote className="ti" size={14} aria-hidden />
      {pending ? "Opening…" : "New note"}
    </button>
  );
}
