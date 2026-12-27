/* How a contractor arranges one client's page. Decisions always come first and money the client owes can't be hidden. */

type Size = "main" | "side" | "full";

/** The parts Pace fills in itself. `locked` ones can move but not be hidden. `size` says where they sit on a computer: beside each other, or across the page. */
export const SECTIONS = [
  { key: "included", label: "What's included", hint: "The quote, line by line", locked: true, size: "main" },
  { key: "logs", label: "From the site", hint: "Daily logs you've shared", size: "main" },
  { key: "photos", label: "Photos", hint: "Every photo from the job", size: "main" },
  { key: "invoices", label: "Invoices and final bill", hint: "What's paid and what's due", locked: true, size: "side" },
  { key: "files", label: "Files", hint: "Everything you've shared", size: "side" },
  { key: "total", label: "Your total", hint: "The quote plus approved changes", size: "side" },
  { key: "timeline", label: "Timeline", hint: "Phases and what's next", size: "full" },
  { key: "history", label: "Change history", hint: "Every change, with dates", size: "full" },
] as const satisfies readonly { key: string; label: string; hint: string; size: Size; locked?: boolean }[];

export type SectionKey = (typeof SECTIONS)[number]["key"];

export type Block =
  | { id: string; type: "section"; key: SectionKey; hidden?: boolean }
  | { id: string; type: "note"; title: string; text: string }
  | { id: string; type: "photos"; title: string; photoIds: string[] }
  | { id: string; type: "file"; title: string; fileId: string }
  | { id: string; type: "link"; title: string; url: string };
export type CustomBlock = Exclude<Block, { type: "section" }>;
/** `cover` puts a front page on the printed quote. */
export type ClientPage = { blocks: Block[]; cover?: boolean };

export const MAX_BLOCKS = 24;
export const MAX_PICKED = 12;

export const sectionOf = (key: SectionKey) => SECTIONS.find((s) => s.key === key)! as { key: SectionKey; label: string; hint: string; size: Size; locked?: boolean };
export const sizeOf = (b: Block): Size => (b.type === "section" ? sectionOf(b.key).size : b.type === "link" ? "side" : "main");

export const standardPage = (): ClientPage => ({ blocks: SECTIONS.map((s) => ({ id: s.key, type: "section", key: s.key })) });

const UUID = /^[0-9a-f-]{36}$/i;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** A link the client can safely follow, or null. */
export function safeUrl(raw: unknown): string | null {
  const v = str(raw, 500);
  if (!v) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

/** Reads a saved or submitted page. Anything unknown is dropped, and a section that's missing goes back at the end. */
export function readPage(raw: unknown): ClientPage {
  const list = Array.isArray((raw as ClientPage | null)?.blocks) ? (raw as { blocks: unknown[] }).blocks.slice(0, MAX_BLOCKS + SECTIONS.length) : [];
  const seen = new Set<string>();
  const blocks: Block[] = [];
  let custom = 0;
  for (const item of list) {
    const b = item as Record<string, unknown> | null;
    if (!b || typeof b.type !== "string") continue;
    if (b.type === "section") {
      const s = SECTIONS.find((x) => x.key === b.key);
      if (!s || seen.has(s.key)) continue;
      seen.add(s.key);
      blocks.push({ id: s.key, type: "section", key: s.key, ...(b.hidden === true && !("locked" in s) ? { hidden: true } : {}) });
      continue;
    }
    if (typeof b.id !== "string" || !UUID.test(b.id) || seen.has(b.id) || ++custom > MAX_BLOCKS) continue;
    const base = { id: b.id, title: str(b.title, 80) };
    if (b.type === "note") blocks.push({ ...base, type: "note", text: str(b.text, 2000) });
    else if (b.type === "photos") blocks.push({ ...base, type: "photos", photoIds: Array.isArray(b.photoIds) ? [...new Set(b.photoIds.filter((x): x is string => typeof x === "string" && UUID.test(x)))].slice(0, MAX_PICKED) : [] });
    else if (b.type === "file" && typeof b.fileId === "string" && UUID.test(b.fileId)) blocks.push({ ...base, type: "file", fileId: b.fileId });
    else if (b.type === "link" && safeUrl(b.url)) blocks.push({ ...base, type: "link", url: safeUrl(b.url)! });
    else continue;
    seen.add(b.id);
  }
  for (const s of SECTIONS) if (!seen.has(s.key)) blocks.push({ id: s.key, type: "section", key: s.key });
  return { blocks, ...((raw as ClientPage | null)?.cover === true ? { cover: true } : {}) };
}

/** Blocks as the client's screen lays them out: runs of two columns, broken by anything that spans the page. */
export function layout(blocks: Block[]) {
  const rows: { main: Block[]; side: Block[]; full: Block | null }[] = [];
  for (const b of blocks) {
    const size = sizeOf(b);
    if (size === "full") rows.push({ main: [], side: [], full: b });
    else {
      if (!rows.length || rows.at(-1)!.full) rows.push({ main: [], side: [], full: null });
      rows.at(-1)![size].push(b);
    }
  }
  return rows;
}
