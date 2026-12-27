import { drawJob } from "../../src/components/art/job-scenes";
import { scenes } from "../../src/components/art/scenes";
import { type Banner, banners, type Look, pictures } from "./banners";

/* Draws one banner on a page canvas. Bundled and run in a browser by scripts/email-assets.mjs. */

const W = 552;
const SCALE = 2;
type Rgb = [number, number, number];

const looks: Record<Look, { field: Rgb; tones: Rgb[]; mark: Rgb[]; dots: Rgb; sky: Rgb }> = {
  red: { field: [255, 57, 26], tones: [[255, 57, 26], [247, 50, 19], [255, 72, 43], [238, 45, 15], [255, 86, 59]], mark: [[252, 252, 250], [255, 244, 241], [252, 252, 250]], dots: [25, 25, 24], sky: [255, 57, 26] },
  ink: { field: [25, 25, 24], tones: [[25, 25, 24], [33, 33, 31], [29, 29, 27], [40, 40, 37], [22, 22, 21]], mark: [[255, 57, 26], [255, 82, 54], [240, 47, 17]], dots: [255, 57, 26], sky: [25, 25, 24] },
  paper: { field: [232, 232, 227], tones: [[232, 232, 227], [226, 226, 220], [236, 236, 232], [221, 221, 215], [240, 240, 236]], mark: [[25, 25, 24], [38, 38, 36], [25, 25, 24]], dots: [25, 25, 24], sky: [232, 232, 227] },
  blush: { field: [255, 213, 204], tones: [[255, 213, 204], [255, 204, 193], [255, 220, 212], [255, 196, 184], [255, 226, 220]], mark: [[255, 57, 26], [240, 47, 17], [255, 72, 43]], dots: [214, 38, 10], sky: [255, 213, 204] },
};

const noise = (x: number, y: number, k = 0) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const css = ([r, g, b]: Rgb) => `rgb(${r} ${g} ${b})`;

const BAYER = (() => {
  let m = [[0]];
  for (let n = 1; n < 8; n *= 2) {
    const next = Array.from({ length: n * 2 }, () => new Array<number>(n * 2).fill(0));
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    m = next;
  }
  return m.flat().map((v) => (v + 0.5) / 64);
})();

function drawScene(c: CanvasRenderingContext2D, b: Extract<Banner, { kind: "scene" }>, h: number) {
  const look = looks[b.look];
  const cell = 1.5;
  const w = Math.round(W / cell);
  const rows = Math.round(h / cell);
  const pen = Object.assign(document.createElement("canvas"), { width: w, height: rows }).getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = "#fff";
  pen.fillRect(0, 0, w, rows);
  if (b.scene) scenes[b.scene](pen, w, rows, 30);
  else drawJob(pen, w, rows, 30, { setting: b.outside ? "outside" : "inside", items: b.items ?? [], dusk: Boolean(b.dusk), seed: b.seed ?? 1 }, true);
  const grey = pen.getImageData(0, 0, w, rows).data;
  c.fillStyle = css(look.field);
  c.fillRect(0, 0, W, h);
  c.fillStyle = css(look.dots);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < w; x++) if (1 - grey[(y * w + x) * 4] / 255 > BAYER[(y & 7) * 8 + (x & 7)]) c.fillRect(x * cell, y * cell, cell, cell);
}

function tile(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, tone: Rgb) {
  c.fillStyle = css(tone);
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function drawTiles(c: CanvasRenderingContext2D, b: Extract<Banner, { kind: "tiles" }>, h: number) {
  const look = looks[b.look];
  const size = 12;
  const cols = W / size;
  const rows = h / size;
  const art = pictures[b.picture];
  const left = Math.round((cols - art[0].length) / 2);
  const top = Math.round((rows - art.length) / 2);
  c.fillStyle = css(look.tones[1]);
  c.fillRect(0, 0, W, h);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const on = art[y - top]?.[x - left] === "#";
      const set = on ? look.mark : look.tones;
      // The wall is calm around the picture and livelier toward the ends.
      const edge = Math.min(1, Math.abs(x - cols / 2) / (cols / 2));
      const n = noise(x, y, 5);
      const tone = on ? set[Math.floor(n * set.length)] : n < 0.35 + (1 - edge) * 0.5 ? set[0] : set[Math.floor(noise(x, y, 9) * set.length)];
      tile(c, x * size + 0.6, y * size + 0.6, size - 1.2, size - 1.2, 3, tone);
    }
}

async function drawScreen(c: CanvasRenderingContext2D, b: Extract<Banner, { kind: "screen" }>, h: number) {
  const look = looks[b.look];
  const t = 26;
  c.fillStyle = css(look.tones[3]);
  c.fillRect(0, 0, W, h);
  c.save();
  c.rotate(Math.PI / 4);
  const reach = Math.ceil((W + h) / t);
  for (let y = -reach; y <= reach; y++)
    for (let x = -reach; x <= reach; x++) {
      const step = (((x - y) % 6) + 6) % 6;
      if (step !== 0 && step !== 5) continue;
      const down = step === 5;
      const tone = look.tones[Math.floor(noise(x, y, down ? 2 : 7) * look.tones.length)];
      tile(c, x * t + 1, y * t + 1, (down ? 1 : 3) * t - 2, (down ? 3 : 1) * t - 2, 6, tone);
    }
  c.restore();
  const img = new Image();
  img.src = (window as unknown as { SHOTS: Record<string, string> }).SHOTS[b.shot];
  await img.decode();
  const sh = (img.height / img.width) * b.w;
  const x = b.w > W ? 34 : (W - b.w) / 2;
  c.save();
  c.shadowColor = "rgb(25 25 24 / 0.34)";
  c.shadowBlur = 44 * SCALE;
  c.shadowOffsetY = 16 * SCALE;
  c.fillStyle = "#fcfcfa";
  c.beginPath();
  c.roundRect(x, b.top, b.w, sh, 12);
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  c.roundRect(x, b.top, b.w, sh, 12);
  c.clip();
  c.imageSmoothingQuality = "high";
  c.drawImage(img, x, b.top, b.w, sh);
  c.restore();
}

async function draw(name: string) {
  const b = banners[name];
  const h = b.h ?? 216;
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = h * SCALE;
  const c = canvas.getContext("2d")!;
  c.scale(SCALE, SCALE);
  // Rounded here, because an email can't be trusted to round a picture.
  c.beginPath();
  c.roundRect(0, 0, W, h, 14);
  c.clip();
  if (b.kind === "scene") drawScene(c, b, h);
  else if (b.kind === "tiles") drawTiles(c, b, h);
  else await drawScreen(c, b, h);
  return canvas.toDataURL("image/png");
}

Object.assign(window, { draw, NAMES: Object.keys(banners) });
