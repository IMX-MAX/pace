import { sendMedia } from "@/server/media";

const VIEWABLE = new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);

/** A job file, for the contractor's team, or for the holder of the client link when the file is shared. */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return sendMedia(request, "file", (await params).id, (f) => ({
    "Content-Disposition": `${VIEWABLE.has(f.type ?? "") ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(f.name ?? "file").replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
    // Checked each time, because sharing can be turned off. A copy the browser already has isn't sent again.
    "Cache-Control": "private, no-cache",
  }));
}
