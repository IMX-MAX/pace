import { sendMedia } from "@/server/media";

/** A scanned receipt, for the contractor's team only. Receipts never reach the client link. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return sendMedia(request, "receipt", (await params).id, () => ({ "Cache-Control": "private, no-store", "Content-Security-Policy": "sandbox" }));
}
