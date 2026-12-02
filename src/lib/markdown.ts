const strip = (line: string) => line.replace(/^\s{0,3}(#{1,6}\s+|[-*+]\s+(\[[ x]\]\s+)?|\d+\.\s+|>\s*)/i, "").replace(/[*_`~]|\[([^\]]*)\]\([^)]*\)/g, "$1").trim();
const lines = (md: string) => md.split("\n").map(strip).filter(Boolean);

/** First line of a Markdown note, as plain text. */
export const noteTitle = (md: string) => lines(md)[0]?.slice(0, 80) || "Untitled note";

/** A short plain-text preview, skipping the line used as the title. */
export const notePreview = (md: string, skipFirst: boolean) => lines(md).slice(skipFirst ? 1 : 0).join(" · ").slice(0, 140) || "Empty";
