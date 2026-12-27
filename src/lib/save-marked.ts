import { type Marks, MARK_WIDTH, paintMarks } from "./marks";

/** Downloads a copy of a photo with its drawing on it, ready to text to a trade. */
export async function saveMarked(src: string, marks: Marks, name = "photo-marked.jpg") {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  ctx.scale(canvas.width / MARK_WIDTH, canvas.width / MARK_WIDTH);
  paintMarks(ctx, marks);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
  if (!blob) throw new Error("encode");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
}
