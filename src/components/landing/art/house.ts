import art from "./house.json";

/* Draws the brand kit's ASCII house on a canvas so it can be built, opened and closed.
   `upper` is the roof and upper floor; `lower` is everything it sits on. */

export const COLS = 200;
export const ROWS = 86;
/** Rows the upper floor rises when the house is fully open. */
export const LIFT_ROWS = 9;
/** Rows of floor plate the kit's Assembly drawing reveals under the upper floor. */
const PLATE_ROWS = 6;

export type HouseFrame = {
  /** Top-left of the drawing and the size of one character cell, in CSS pixels. */
  x: number;
  y: number;
  cw: number;
  ch: number;
  /** 0 is a faint plan, 1 is the finished house. */
  build: number;
  /** 0 closed, 1 open. */
  lift: number;
  /** 0 to 1 as the drawing first appears. */
  intro: number;
  ink: string;
  signal: string;
  /** Right edge to fade the drawing out at, in CSS pixels. Omit to leave it whole. */
  fade?: { from: number; to: number; amount: number };
};

type Cell = { c: number; r: number; glyph: number; upper: boolean; hot: boolean; guide: boolean; born: number; seed: number };

const span = art.span as (0 | [number, number])[];
const glyphs = [...new Set((art.upper.join("") + art.lower.join("") + "+:").replace(/ /g, ""))];
const glyphIndex = new Map(glyphs.map((g, i) => [g, i]));

function noise(c: number, r: number) {
  const n = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function buildCells(): Cell[] {
  const hot = new Set(art.hot);
  const cells: Cell[] = [];
  const read = (rows: string[], upper: boolean) =>
    rows.forEach((row, r) => {
      for (let c = 0; c < row.length; c++) {
        const char = row[c];
        if (char === " ") continue;
        const seed = noise(c, r);
        const house = upper || (c >= 30 && c <= 150 && r < 83);
        cells.push({
          c,
          r,
          glyph: glyphIndex.get(char) ?? 0,
          upper,
          hot: !upper && hot.has(r * COLS + c),
          guide: char === "!",
          // The build runs from the ground up. The site around the house is always there.
          born: house ? 0.04 + 0.8 * (1 - (r - 10) / 74) + seed * 0.14 : -1,
          seed,
        });
      }
    });
  read(art.lower, false);
  read(art.upper, true);
  for (let r = 0; r < ROWS; r += 6)
    for (let c = 0; c < COLS; c += 10)
      cells.push({ c, r, glyph: glyphIndex.get("+")!, upper: false, hot: true, guide: false, born: -1, seed: noise(c, r) });
  return cells;
}

export class House {
  private ctx: CanvasRenderingContext2D;
  private cells = buildCells();
  private atlas = document.createElement("canvas");
  private atlasKey = "";
  private layers = Array.from({ length: 4 }, () => document.createElement("canvas"));
  private layersKey = "";
  private gw = 0;
  private gh = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2d canvas unavailable");
    this.ctx = ctx;
  }

  resize(width: number, height: number) {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.width = width;
    this.height = height;
    this.canvas.width = Math.round(width * this.dpr);
    this.canvas.height = Math.round(height * this.dpr);
  }

  private stampCrosses(ctx: CanvasRenderingContext2D, ox: number, oy: number, cw: number, ch: number) {
    const plus = glyphIndex.get("+")!;
    for (let r = 0; r < ROWS; r += 6)
      for (let c = 0; c < COLS; c += 10) ctx.drawImage(this.atlas, plus * this.gw, this.gh, this.gw, this.gh, ox + c * cw - 1, oy + r * ch - 1, this.gw, this.gh);
  }

  /** The finished house as [lower, outline of the upper floor, upper, guide marks]. */
  private paintLayers(cw: number, ch: number) {
    if (this.layersKey === this.atlasKey) return this.layers;
    this.layersKey = this.atlasKey;
    const { atlas, gw, gh } = this;
    const [lower, mask, upper, guides] = this.layers.map((layer) => {
      layer.width = Math.ceil(COLS * cw) + 4;
      layer.height = Math.ceil(ROWS * ch) + 4;
      return layer.getContext("2d")!;
    });
    span.forEach((s, c) => {
      if (s) mask.fillRect(1 + c * cw, 1 + s[0] * ch, cw + 0.5, (s[1] - s[0] + 1) * ch);
    });
    for (const cell of this.cells) {
      if (cell.glyph === glyphIndex.get("+") && cell.hot && cell.born < 0) continue;
      const to = cell.guide ? guides : cell.upper ? upper : lower;
      to.drawImage(atlas, cell.glyph * gw, cell.hot || cell.guide ? gh : 0, gw, gh, cell.c * cw, cell.r * ch, gw, gh);
    }
    return this.layers;
  }

  /** Forces the characters to be redrawn, for example once the font has loaded. */
  invalidate() {
    this.atlasKey = "";
    this.layersKey = "";
  }

  private paintAtlas(f: HouseFrame) {
    const key = `${f.cw.toFixed(2)}|${f.ch.toFixed(2)}|${f.ink}|${f.signal}|${this.dpr}`;
    if (key === this.atlasKey) return;
    this.atlasKey = key;
    this.gw = Math.ceil(f.cw * this.dpr) + 2;
    this.gh = Math.ceil(f.ch * this.dpr) + 2;
    this.atlas.width = this.gw * glyphs.length;
    this.atlas.height = this.gh * 2;
    const ctx = this.atlas.getContext("2d")!;
    ctx.font = `${f.ch * 1.05 * this.dpr}px "Pace Mono", Menlo, Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    [f.ink, f.signal].forEach((fill, row) => {
      ctx.fillStyle = fill;
      glyphs.forEach((g, i) => ctx.fillText(g, (i + 0.5) * this.gw, (row + 0.82) * this.gh));
    });
  }

  draw(f: HouseFrame) {
    this.paintAtlas(f);
    const { ctx, atlas, dpr, gw, gh } = this;
    const cw = f.cw * dpr;
    const ch = f.ch * dpr;
    const ox = f.x * dpr;
    const oy = f.y * dpr;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const off = f.lift * LIFT_ROWS;

    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);

    // A finished house only moves, so its layers are drawn once and reused.
    if (f.build >= 1 && f.intro >= 1) {
      const [lower, mask, upper, guides] = this.paintLayers(cw, ch);
      ctx.drawImage(lower, ox - 1, oy - 1);
      if (f.lift >= 0.5) ctx.drawImage(guides, ox - 1, oy - 1);
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(mask, ox - 1, oy - 1 - off * ch);
      ctx.globalCompositeOperation = "source-over";
      ctx.drawImage(upper, ox - 1, oy - 1 - off * ch);
      this.stampCrosses(ctx, ox, oy, cw, ch);
    } else {
      const edge = f.build * 1.06;
      const ghosts: number[] = [];
      const stamp = (glyph: number, hot: boolean, c: number, r: number) => {
        const x = ox + c * cw;
        const y = oy + r * ch;
        if (x < -cw || x > W || y < -ch || y > H) return;
        ctx.drawImage(atlas, glyph * gw, hot ? gh : 0, gw, gh, x - 1, y - 1, gw, gh);
      };
      for (let i = 0; i < this.cells.length; i++) {
        const cell = this.cells[i];
        if (cell.guide || cell.seed > f.intro) continue;
        if (!cell.upper && cell.born >= 0) {
          const s = span[cell.c];
          // Hidden behind the upper floor, which is always closed while the house is being built.
          if (s && cell.r >= s[0] && cell.r <= s[1]) continue;
        }
        if (cell.born > edge) {
          ghosts.push(i);
          continue;
        }
        // The row being built is drawn in signal.
        const front = f.build > 0 && f.build < 1 && cell.born > edge - 0.03;
        stamp(cell.glyph, cell.hot || front, cell.c, cell.r);
      }
      // The part that is not built yet, as a faint plan.
      ctx.globalAlpha = 0.28;
      for (const i of ghosts) stamp(this.cells[i].glyph, false, this.cells[i].c, this.cells[i].r);
      ctx.globalAlpha = 1;
    }

    // Guide lines between the lifted floor and the plate it sits on.
    if (off > PLATE_ROWS) {
      const colon = glyphIndex.get(":")!;
      for (const c of [35, 103, 146]) {
        const s = span[c];
        if (!s) continue;
        for (let r = s[1] - PLATE_ROWS; r > s[1] - off + 0.5; r--) ctx.drawImage(atlas, colon * gw, gh, gw, gh, ox + c * cw - 1, oy + r * ch - 1, gw, gh);
      }
    }

    if (f.fade && f.fade.amount > 0) {
      const g = ctx.createLinearGradient(f.fade.from * dpr, 0, f.fade.to * dpr, 0);
      g.addColorStop(0, "rgb(0 0 0 / 0)");
      g.addColorStop(1, `rgb(0 0 0 / ${f.fade.amount})`);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = g;
      ctx.fillRect(f.fade.from * dpr, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }
  }
}
