import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import type { EditorView, NodeView } from "@milkdown/kit/prose/view";
import { type Icon, IconArrowBackUp, IconCaretRight, IconExternalLink, IconFile, IconFileText, IconLink, IconEdit, IconPaperclip, IconTrash } from "@/lib/icons";
import { TONES } from "./blocks";

export type NoteFile = { id: string; name: string; size: string };

/** What the blocks need from the page around them: the job's other notes and files, and how to open or add to them. */
export type Bridge = {
  notes: Map<string, string>;
  files: Map<string, NoteFile>;
  open: (href: string) => void;
  upload: (file: File) => Promise<NoteFile | null>;
  accept: string;
  /** Redraws, for when a linked note is renamed. */
  watchers: Set<() => void>;
};

type GetPos = () => number | undefined;

export const svg = (I: Icon, size = 16) => renderToStaticMarkup(createElement(I, { size, stroke: 1.75, "aria-hidden": true }));

function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}, ...children: (Node | string)[]) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) el.setAttribute(k, v);
  el.append(...children);
  return el;
}
function iconButton(I: Icon, label: string, run: () => void, words = false) {
  const b = h("button", { type: "button", class: "nb-btn", ...(words ? {} : { "aria-label": label, title: label }) });
  b.innerHTML = svg(I);
  if (words) b.append(label);
  b.onclick = run;
  return b;
}
function setAttrs(view: EditorView, getPos: GetPos, attrs: Record<string, unknown>) {
  const pos = getPos();
  const node = pos === undefined ? null : view.state.doc.nodeAt(pos);
  if (node) view.dispatch(view.state.tr.setNodeMarkup(pos!, undefined, { ...node.attrs, ...attrs }));
}
const outside = (content: HTMLElement) => (m: { target: Node; type: string }) => m.type !== "selection" && !content.contains(m.target);

/** Focus and block: text set apart, with a colour. */
export function toneView(start: PmNode, view: EditorView, getPos: GetPos): NodeView {
  const contentDOM = h("div", { class: "nb-body" });
  const dots = TONES.map((tone) => {
    const b = h("button", { type: "button", "data-tone": tone, "aria-label": `Make it ${tone}`, title: tone[0].toUpperCase() + tone.slice(1) });
    b.onclick = () => setAttrs(view, getPos, { tone });
    return b;
  });
  const bar = h("div", { class: "nb-tones", contenteditable: "false", role: "group", "aria-label": "Colour" }, ...dots);
  const dom = h("div", { class: "nb-callout" }, contentDOM, bar);
  const draw = (n: PmNode) => {
    dom.dataset.kind = n.attrs.kind;
    dom.dataset.tone = n.attrs.tone;
    for (const d of dots) d.setAttribute("aria-pressed", String(d.dataset.tone === n.attrs.tone));
  };
  draw(start);
  return { dom, contentDOM, update: (n) => n.type === start.type && (draw(n), true), ignoreMutation: outside(contentDOM), stopEvent: (e) => bar.contains(e.target as Node) };
}

/** A line that folds away whatever is under it. */
export function toggleView(start: PmNode, view: EditorView, getPos: GetPos): NodeView {
  const contentDOM = h("div", { class: "nb-body" });
  const arrow = h("button", { type: "button", class: "nb-arrow", contenteditable: "false" });
  arrow.innerHTML = svg(IconCaretRight, 15);
  const dom = h("div", { class: "nb-toggle" }, arrow, contentDOM);
  let open = Boolean(start.attrs.open);
  arrow.onclick = () => setAttrs(view, getPos, { open: !open });
  const draw = (n: PmNode) => {
    open = Boolean(n.attrs.open);
    dom.dataset.open = String(open);
    dom.dataset.empty = String(n.childCount < 2);
    arrow.setAttribute("aria-expanded", String(open));
    arrow.setAttribute("aria-label", open ? "Fold" : "Unfold");
  };
  draw(start);
  return { dom, contentDOM, update: (n) => n.type === start.type && (draw(n), true), ignoreMutation: outside(contentDOM), stopEvent: (e) => arrow.contains(e.target as Node) };
}

const noteId = (href: string) => /\/notes\/([0-9a-f-]{36})$/i.exec(href)?.[1];
const fileId = (href: string) => /^\/api\/files\/([0-9a-f-]{36})$/i.exec(href)?.[1];

/** Accepts what people paste ("supplier.ca/hoods") and refuses anything that isn't a web page. */
export function webAddress(raw: string) {
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

/** Page, card, link and file: one line or tile that opens something else. */
export const embedView = (bridge: Bridge) => (start: PmNode, view: EditorView, getPos: GetPos): NodeView => {
  const dom = h("div", { class: "nb-embed", contenteditable: "false" });
  let node = start;
  let editing = false;

  const tile = (I: Icon, title: string, detail: string, href: string, inApp: boolean) => {
    const face = h("span", { class: "nb-embed__icon" });
    face.innerHTML = svg(I, 18);
    const words = h("span", { class: "nb-embed__words" }, h("b", {}, title), ...(detail ? [h("span", {}, detail)] : []));
    const a = h("a", { class: "nb-embed__open", href, draggable: "false", ...(inApp ? {} : { target: "_blank", rel: "noopener noreferrer" }) }, face, words);
    if (inApp)
      a.onclick = (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        bridge.open(href);
      };
    return a;
  };
  const gone = (words: string) => h("span", { class: "nb-embed__open", "data-gone": "" }, words);

  const linkForm = () => {
    const url = h("input", { class: "input", placeholder: "Paste a link", "aria-label": "Link", inputmode: "url", value: node.attrs.href });
    const title = h("input", { class: "input", placeholder: "Name (optional)", "aria-label": "Name", maxlength: "140", value: node.attrs.href ? node.attrs.title : "" });
    const save = h("button", { type: "submit", class: "btn btn--primary btn--sm" }, "Save");
    const error = h("span", { class: "nb-embed__error", role: "alert" });
    const form = h("form", { class: "nb-embed__form" }, url, title, save, error);
    form.onsubmit = (e) => {
      e.preventDefault();
      const to = webAddress(url.value.trim());
      if (!to) return void (error.textContent = "That doesn't look like a web address.");
      editing = false;
      setAttrs(view, getPos, { href: to.href, title: title.value.trim() || to.hostname.replace(/^www\./, "") });
    };
    if (editing || !node.attrs.href) requestAnimationFrame(() => url.focus());
    return form;
  };

  const filePicker = () => {
    const input = h("input", { type: "file", accept: bridge.accept, hidden: "" });
    const add = iconButton(IconPaperclip, "Upload a file", () => input.click(), true);
    const attach = (f: NoteFile) => setAttrs(view, getPos, { href: `/api/files/${f.id}`, title: f.name });
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      add.disabled = true;
      add.lastChild!.textContent = `Adding ${file.name}…`;
      const saved = await bridge.upload(file);
      if (saved) attach(saved);
      else draw();
    };
    const known = [...bridge.files.values()].map((f) => {
      const b = h("button", { type: "button", class: "nb-btn" });
      b.innerHTML = svg(IconFile);
      b.append(h("span", { class: "truncate" }, f.name));
      b.onclick = () => attach(f);
      return b;
    });
    return h("div", { class: "nb-embed__files" }, add, input, ...(known.length ? [h("span", { class: "nb-embed__or" }, "or one already on this job"), h("div", { class: "nb-embed__known" }, ...known)] : []));
  };

  function draw() {
    const { kind, href, title } = node.attrs as { kind: string; href: string; title: string };
    dom.dataset.kind = kind;
    const tools: Node[] = [];
    let main: Node;
    if (kind === "page" || kind === "card") {
      const id = noteId(href);
      const name = id ? bridge.notes.get(id) : undefined;
      main = name === undefined ? gone(`${title && title !== "Untitled" ? title : "This page"} was deleted`) : tile(IconFileText, name || "Untitled", kind === "card" ? "Page in this job's notes" : "", href, true);
    } else if (kind === "file") {
      const f = bridge.files.get(fileId(href) ?? "");
      main = !href ? filePicker() : f ? tile(IconFile, f.name, f.size, href, false) : gone(`${title} was deleted`);
    } else {
      const to = webAddress(href);
      main = editing || !to ? linkForm() : tile(IconLink, title || to.hostname, to.hostname.replace(/^www\./, "") + (to.pathname === "/" ? "" : to.pathname), to.href, false);
      if (!editing && to) {
        tools.push(iconButton(IconEdit, "Edit link", () => {
          editing = true;
          draw();
        }));
      }
    }
    if (href && kind !== "page" && kind !== "card" && !editing) {
      const mark = h("span", { class: "nb-embed__out" });
      mark.innerHTML = svg(IconExternalLink, 15);
      tools.push(mark);
    }
    dom.replaceChildren(main, ...tools);
  }

  draw();
  bridge.watchers.add(draw);
  return {
    dom,
    update(n) {
      if (n.type !== start.type) return false;
      if (n.attrs.kind !== node.attrs.kind || n.attrs.href !== node.attrs.href || n.attrs.title !== node.attrs.title) {
        node = n;
        draw();
      } else node = n;
      return true;
    },
    destroy: () => void bridge.watchers.delete(draw),
    ignoreMutation: () => true,
    stopEvent: (e) => !e.type.startsWith("drag") && e.type !== "drop",
  };
};

/* -- Sketch ------------------------------------------------------------------------- */

type Stroke = { d: string; c: string; w: number };
const INKS = ["ink", "red", "blue"];
const WIDTH = 800;
const HEIGHT = 360;
/** Leaves room in the note, which holds 200,000 characters in all. */
const FULL = 60_000;

/** One stroke per line: colour, width, path. The path only ever holds numbers, so a pasted note can't smuggle markup in. */
const readStrokes = (s: string): Stroke[] =>
  s.split("\n").flatMap((line) => {
    const m = /^(ink|red|blue) ([1-9]) (M[\d ML]+)$/.exec(line);
    return m ? [{ c: m[1], w: Number(m[2]), d: m[3] }] : [];
  });
const writeStrokes = (all: Stroke[]) => all.map((s) => `${s.c} ${s.w} ${s.d}`).join("\n");

export function sketchView(start: PmNode, view: EditorView, getPos: GetPos): NodeView {
  const NS = "http://www.w3.org/2000/svg";
  const board = document.createElementNS(NS, "svg");
  board.setAttribute("viewBox", `0 0 ${WIDTH} ${HEIGHT}`);
  board.setAttribute("role", "img");
  let strokes = readStrokes(start.attrs.strokes);
  let drawing = !strokes.length;
  let ink = "ink";
  let live: { path: SVGPathElement; pts: [number, number][] } | null = null;

  const path = (s: Stroke) => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", s.d);
    p.setAttribute("data-ink", s.c);
    p.setAttribute("stroke-width", String(s.w));
    return p;
  };
  const save = () => setAttrs(view, getPos, { strokes: writeStrokes(strokes) });
  const at = (e: PointerEvent): [number, number] => {
    const r = board.getBoundingClientRect();
    const fit = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)));
    return [fit(((e.clientX - r.left) / r.width) * WIDTH, WIDTH), fit(((e.clientY - r.top) / r.height) * HEIGHT, HEIGHT)];
  };
  const line = (pts: [number, number][]) => `M${pts[0].join(" ")}${(pts.length > 1 ? pts.slice(1) : pts).map((p) => `L${p.join(" ")}`).join("")}`;

  board.onpointerdown = (e) => {
    if (!drawing || e.button) return;
    e.preventDefault();
    if (writeStrokes(strokes).length > FULL) return void (hint.textContent = "This sketch is full. Start another one.");
    board.setPointerCapture(e.pointerId);
    const pts = [at(e)];
    live = { pts, path: path({ d: line(pts), c: ink, w: 3 }) };
    board.append(live.path);
  };
  board.onpointermove = (e) => {
    if (!live) return;
    const p = at(e);
    const last = live.pts[live.pts.length - 1];
    if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 3) return;
    live.pts.push(p);
    live.path.setAttribute("d", line(live.pts));
  };
  board.onpointerup = board.onpointercancel = () => {
    if (!live) return;
    strokes = [...strokes, { d: line(live.pts), c: ink, w: 3 }];
    live = null;
    save();
  };

  const inks = INKS.map((c) => {
    const b = h("button", { type: "button", class: "nb-ink", "data-ink": c, "aria-label": { ink: "Black pen", red: "Red pen", blue: "Blue pen" }[c]! });
    b.onclick = () => {
      ink = c;
      draw();
    };
    return b;
  });
  const undo = iconButton(IconArrowBackUp, "Undo", () => ((strokes = strokes.slice(0, -1)), save()));
  const clear = iconButton(IconTrash, "Clear", () => ((strokes = []), save()));
  const mode = h("button", { type: "button", class: "btn btn--outline btn--sm" });
  mode.onclick = () => {
    drawing = !drawing;
    draw();
  };
  const hint = h("span", { class: "nb-sketch__hint" });
  const tools = h("div", { class: "nb-sketch__pens" }, ...inks, undo, clear);
  const bar = h("div", { class: "nb-sketch__bar" }, tools, hint, mode);
  const dom = h("div", { class: "nb-sketch", contenteditable: "false" }, board, bar);

  function draw() {
    dom.dataset.drawing = String(drawing);
    board.setAttribute("aria-label", strokes.length ? "Sketch" : "Empty sketch");
    board.replaceChildren(...strokes.map(path));
    for (const b of inks) b.setAttribute("aria-pressed", String(b.dataset.ink === ink));
    undo.disabled = clear.disabled = !strokes.length;
    hint.textContent = drawing && !strokes.length ? "Draw with your finger or mouse" : "";
    tools.hidden = !drawing;
    mode.textContent = drawing ? "Done" : "Draw";
  }
  draw();
  return {
    dom,
    update(n) {
      if (n.type !== start.type) return false;
      if (n.attrs.strokes !== writeStrokes(strokes)) strokes = readStrokes(n.attrs.strokes);
      draw();
      return true;
    },
    ignoreMutation: () => true,
    stopEvent: (e) => !e.type.startsWith("drag"),
  };
}
