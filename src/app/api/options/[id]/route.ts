import { sendMedia } from "@/server/media";

/** The picture on a product choice, for the contractor's team or whoever holds that job's client link. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return sendMedia(request, "option", (await params).id, () => ({ "Cache-Control": "private, max-age=31536000, immutable" }));
}
