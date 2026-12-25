"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteClients } from "@/app/actions/clients";
import { SidePanel } from "@/components/ui/side-panel";
import { useRunAction } from "@/components/ui/use-run-action";
import { IconEdit, IconTrash } from "@/lib/icons";
import { ClientForm, type ClientRow } from "./client-list";

/** Edit and remove, on a client's own page. */
export function ClientActions({ client }: { client: ClientRow }) {
  const [open, setOpen] = useState(false);
  const run = useRunAction();
  const router = useRouter();
  return (
    <>
      <button type="button" className="btn btn--outline btn--sm" onClick={() => setOpen(true)}>
        <IconEdit className="ti" size={14} aria-hidden />
        Edit
      </button>
      <button
        type="button"
        className="icon-btn"
        aria-label={`Remove ${client.name}`}
        data-tip="Remove client"
        onClick={async () => {
          const ok = await run(() => deleteClients([client.id]), {
            confirm: { title: `Remove ${client.name}?`, body: client.jobs ? "Their jobs stay, with no client attached. Client links keep working." : "They have no jobs. This can't be undone.", confirmLabel: "Remove", tone: "danger" },
          });
          if (ok) router.push("/app/clients");
        }}
      >
        <IconTrash className="ti" size={14} aria-hidden />
      </button>
      <SidePanel open={open} onClose={() => setOpen(false)} title="Edit client" sub={client.name}>
        <ClientForm key={String(open)} client={client} onDone={() => setOpen(false)} />
      </SidePanel>
    </>
  );
}
