const MAX_EDGE = 1600;

/** Shrinks to 1600px JPEG in the browser so uploads stay small on site Wi‑Fi. */
export async function resizePhoto(file: Blob, edge = MAX_EDGE, name = "photo.jpg"): Promise<File> {
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext("2d")!;
    // JPEG has no see-through, and product pictures often do.
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.82));
    return new File([blob], (file instanceof File ? file.name : name).replace(/\.\w+$/, ".jpg"), { type: "image/jpeg", lastModified: file instanceof File ? file.lastModified : Date.now() });
  } finally {
    bitmap.close();
  }
}
