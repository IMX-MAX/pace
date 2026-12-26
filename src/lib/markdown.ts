const strip = (line: string) =>
  line
    .replace(/<br\s*\/?>/gi, "") // the editor writes these for blank lines
    .replace(/^\s*(```.*|\|?[\s:|-]+\|[\s:|-]*)$/, "") // code fences and table rules
    .replace(/^\s{0,3}(#{1,6}\s+|[-*+]\s+(\[[ x]\]\s+)?|\d+\.\s+|>\s*)/i, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(?<![\\\w])[*_`~]+|(?<!\\)[*_`~]+(?!\w)/g, "") // emphasis marks, not the underscore in side_door
    .replace(/(?<!\\)\|/g, " ")
    .replace(/\\([\\`*_{}[\]()#+\-.!|~<>])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
/* Sketches and the marks that name a block (see components/notes/blocks.ts) aren't words anyone wrote. */
const words = (md: string) => md.replace(/^[>\s]*```sketch[\s\S]*?(```|$)/gm, "").replace(/^[>\s]*\[!(focus|block|toggle|caption|rule)[^\]\n]*\][ \t]*$/gm, "");
const lines = (md: string) => words(md).split("\n").map(strip).filter(Boolean);

/** First line of a Markdown note, as plain text. */
export const noteTitle = (md: string) => lines(md)[0]?.slice(0, 80) || "Untitled note";

/** A short plain-text preview, skipping the line used as the title. */
export const notePreview = (md: string, skipFirst: boolean) => lines(md).slice(skipFirst ? 1 : 0).join(" · ").slice(0, 140) || "Empty";
