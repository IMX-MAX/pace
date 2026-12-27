import type { ArtItem } from "../../src/lib/job-art";

/* Every picture used in an email. `scene` is one of the app's dot drawings, `tiles` is a small picture laid
   in soft square tiles, and `screen` is a real piece of the app on a tiled wall. */
export type Banner =
  | { kind: "scene"; look: Look; scene?: "street" | "site" | "rooftops" | "valley"; items?: ArtItem[]; outside?: boolean; dusk?: boolean; seed?: number; h?: number }
  | { kind: "tiles"; look: Look; picture: Picture; h?: number }
  | { kind: "screen"; look: Look; shot: "ask" | "inc" | "co" | "sch" | "bill"; w: number; top: number; h?: number };

export type Look = "red" | "ink" | "paper" | "blush";

export const banners: Record<string, Banner> = {
  // To the client: quiet drawings of a home, so the contractor's own name leads.
  "client-link": { kind: "scene", look: "paper", items: ["house", "tree"], outside: true, seed: 12 },
  "client-quote": { kind: "scene", look: "paper", items: ["house", "framing", "ladder", "tree"], outside: true, seed: 26 },
  "client-change": { kind: "scene", look: "paper", items: ["sawhorse", "ladder", "drywall", "lumber", "panel"], seed: 9 },
  "client-choose": { kind: "scene", look: "paper", items: ["tile", "cabinets", "paint", "flooring"], seed: 21 },
  "client-dates": { kind: "scene", look: "paper", items: ["addition", "crane", "lumber"], outside: true, seed: 33 },
  "client-photos": { kind: "scene", look: "paper", items: ["window", "ladder", "paint", "sawhorse", "door"], seed: 5 },
  "client-done": { kind: "scene", look: "blush", scene: "street" },
  "client-question": { kind: "tiles", look: "paper", picture: "question" },
  "client-money": { kind: "tiles", look: "paper", picture: "dollar" },
  "client-late": { kind: "tiles", look: "blush", picture: "clock" },
  "client-yes": { kind: "tiles", look: "blush", picture: "check" },
  "client-chat": { kind: "tiles", look: "paper", picture: "chat" },

  // To the contractor, when something happens on a job.
  approved: { kind: "tiles", look: "red", picture: "check" },
  declined: { kind: "tiles", look: "ink", picture: "cross" },
  answered: { kind: "tiles", look: "blush", picture: "question" },
  message: { kind: "tiles", look: "blush", picture: "chat" },
  waiting: { kind: "tiles", look: "ink", picture: "clock" },
  week: { kind: "tiles", look: "red", picture: "sun" },

  // Account, team and plan.
  confirm: { kind: "tiles", look: "red", picture: "mail" },
  password: { kind: "tiles", look: "ink", picture: "key" },
  locked: { kind: "tiles", look: "ink", picture: "lock" },
  team: { kind: "tiles", look: "red", picture: "people" },
  receipt: { kind: "tiles", look: "blush", picture: "dollar" },
  card: { kind: "tiles", look: "ink", picture: "card" },
  renew: { kind: "tiles", look: "blush", picture: "calendar" },
  usage: { kind: "tiles", look: "blush", picture: "bars" },
  goodbye: { kind: "scene", look: "blush", items: ["door", "shelves", "ladder"], seed: 40 },

  // Getting started and marketing.
  welcome: { kind: "scene", look: "red", scene: "site", h: 260 },
  "first-job": { kind: "scene", look: "red", items: ["house", "framing", "tree"], outside: true, seed: 8 },
  "come-back": { kind: "scene", look: "ink", scene: "rooftops" },
  updates: { kind: "scene", look: "red", scene: "street", h: 260 },
  demo: { kind: "scene", look: "red", items: ["sawhorse", "ladder", "window", "lumber", "door"], seed: 17 },
  compare: { kind: "scene", look: "red", scene: "rooftops" },
  guide: { kind: "scene", look: "blush", items: ["desk", "shelves", "window", "sofa"], seed: 28 },
  "season": { kind: "scene", look: "blush", items: ["house", "deck", "garden", "tree"], outside: true, seed: 14, h: 260 },
  "screen-quote": { kind: "screen", look: "red", shot: "inc", w: 470, top: 34, h: 250 },
  "screen-approve": { kind: "screen", look: "red", shot: "ask", w: 480, top: 40, h: 230 },
  "screen-change": { kind: "screen", look: "ink", shot: "co", w: 480, top: 40, h: 230 },
  "screen-schedule": { kind: "screen", look: "red", shot: "sch", w: 690, top: 34, h: 300 },
  "screen-bill": { kind: "screen", look: "blush", shot: "bill", w: 440, top: 34, h: 300 },
};

export type Picture = keyof typeof pictures;
export const pictures = {
  check: ["............##", "...........###", "..........###.", ".........###..", "##......###...", "###....###....", ".###..###.....", "..######......", "...####.......", "....##........"],
  cross: ["##......##", "###....###", ".###..###.", "..######..", "...####...", "...####...", "..######..", ".###..###.", "###....###", "##......##"],
  key: [".#####..........", "#######.........", "##...###########", "##...###########", "#######....##.##", ".#####.....##.##", "...........##..."],
  lock: ["...####...", "..######..", "..##..##..", "..##..##..", "##########", "##########", "####..####", "####..####", "##########", "##########"],
  mail: ["################", ".##############.", "#.############.#", "##.##########.##", "###..######..###", "#####..##..#####", "#######..#######", "################", "################", "################"],
  chat: [".##############.", "################", "################", "###..##..##..###", "###..##..##..###", "################", "################", ".##############.", "...###..........", "...##...........", "...#............"],
  dollar: ["....##....", ".########.", "##########", "##..##....", "#########.", ".#########", "....##..##", "##########", ".########.", "....##...."],
  calendar: ["...##......##...", ".##############.", "################", "################", "................", "################", "##..##..##..####", "################", "##..##..##..####", "################", ".##############."],
  people: ["...####.......", "..######......", "..######...##.", "...####....##.", ".........######", ".######..######", "########...##.", "########...##.", "########......"],
  question: [".########.", "##########", "###....###", ".......###", ".....####.", "....###...", "....##....", "..........", "....##....", "....##...."],
  card: [".##############.", "################", "................", "................", "################", "################", "##....##########", "################", ".##############."],
  clock: ["...######...", ".##########.", ".####..####.", "#####..#####", "#####..#####", "#####....###", "############", ".##########.", ".##########.", "...######..."],
  bars: ["............###", "............###", "............###", "........###.###", "........###.###", "....###.###.###", "....###.###.###", "###.###.###.###", "###.###.###.###"],
  sun: [".....##.....", ".#...##...#.", "..#......#..", "....####....", "...######...", "##.######.##", "##.######.##", "...######...", "....####....", "..#......#..", ".#...##...#.", ".....##....."],
} as const;
