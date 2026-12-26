/* What a job's banner shows. The drawings themselves are in components/art/job-scenes. */

export const INSIDE = ["cabinets", "range", "fridge", "island", "sink", "vanity", "tub", "shower", "toilet", "laundry", "sofa", "media", "fireplace", "bed", "desk", "shelves", "stairs", "window", "door", "tile", "flooring", "paint", "ladder", "sawhorse", "lumber", "drywall", "panel"] as const;
export const OUTSIDE = ["house", "garage", "deck", "fence", "roofing", "addition", "framing", "shed", "pergola", "patio", "garden", "tree", "crane", "excavator", "ladder", "lumber", "sawhorse", "stairs", "window", "door"] as const;
export type ArtItem = (typeof INSIDE)[number] | (typeof OUTSIDE)[number];
export type JobArt = { setting: "inside" | "outside"; items: ArtItem[]; dusk: boolean; seed: number };

export const MOST_ITEMS = 5;

/** A number from a string, so one job always gets the same trees and clouds. */
export function seedOf(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return (h >>> 0) % 100000;
}

const WORDS: [RegExp, "inside" | "outside", ArtItem[]][] = [
  [/kitchen|pantry/i, "inside", ["range", "island", "cabinets", "fridge"]],
  [/bath|ensuite|powder|washroom/i, "inside", ["vanity", "tub", "shower", "toilet"]],
  [/laundry|mud ?room/i, "inside", ["laundry", "shelves", "door"]],
  [/basement|rec room|suite/i, "inside", ["stairs", "sofa", "media", "window"]],
  [/attic|loft/i, "inside", ["stairs", "window", "bed", "desk"]],
  [/floor|hardwood|vinyl|carpet/i, "inside", ["flooring", "window", "lumber"]],
  [/tile|backsplash/i, "inside", ["tile", "cabinets", "sawhorse"]],
  [/paint/i, "inside", ["paint", "ladder", "window"]],
  [/drywall|plaster/i, "inside", ["drywall", "ladder", "sawhorse"]],
  [/electric|panel|wiring/i, "inside", ["panel", "ladder"]],
  [/deck|porch/i, "outside", ["house", "deck", "tree"]],
  [/fence|gate/i, "outside", ["house", "fence", "tree"]],
  [/roof|shingle|eaves|soffit/i, "outside", ["roofing", "ladder", "tree"]],
  [/garage/i, "outside", ["garage", "lumber", "tree"]],
  [/addition|extension|second storey|framing/i, "outside", ["house", "addition", "crane"]],
  [/shed/i, "outside", ["shed", "house", "tree"]],
  [/patio|interlock|paver|pergola/i, "outside", ["house", "patio", "pergola"]],
  [/garden|landscap|yard|sod/i, "outside", ["house", "garden", "tree"]],
  [/foundation|excavat|waterproof/i, "outside", ["house", "excavator"]],
];

/** A banner read straight off the words, for when the model isn't there to read them. */
export function artFromWords(text: string, seed: number): JobArt {
  const found = WORDS.find(([re]) => re.test(text));
  return { setting: found?.[1] ?? "outside", items: found?.[2] ?? ["house", "framing", "crane"], dusk: seed % 4 === 0, seed };
}

/** A job's banner: the one drawn for it, or one read off its name until then. */
export function artOf(job: { id: string; name: string; art: JobArt | null }) {
  return (job.art && cleanArt(job.art, job.art.seed)) || artFromWords(job.name, seedOf(job.id));
}

/** Keeps only what can actually be drawn. Returns null when nothing usable is left. */
export function cleanArt(raw: unknown, seed: number): JobArt | null {
  const r = (raw ?? {}) as { setting?: unknown; items?: unknown; dusk?: unknown };
  const setting = r.setting === "inside" ? "inside" : r.setting === "outside" ? "outside" : null;
  if (!setting || !Array.isArray(r.items)) return null;
  const allowed: readonly string[] = setting === "inside" ? INSIDE : OUTSIDE;
  const items = [...new Set(r.items.filter((i): i is ArtItem => typeof i === "string" && allowed.includes(i)))].slice(0, MOST_ITEMS);
  return items.length ? { setting, items, dusk: r.dusk === true, seed } : null;
}
