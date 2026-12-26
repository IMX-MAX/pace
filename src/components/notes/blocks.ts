import { editorViewCtx } from "@milkdown/kit/core";
import type { Ctx } from "@milkdown/kit/ctx";
import { clearTextInCurrentBlockCommand } from "@milkdown/kit/preset/commonmark";
import { commandsCtx } from "@milkdown/kit/core";
import type { Node as PmNode } from "@milkdown/kit/prose/model";
import { Plugin, TextSelection } from "@milkdown/kit/prose/state";
import { $nodeSchema, $prose, $remark, $view } from "@milkdown/kit/utils";
import { type Bridge, embedView, sketchView, toggleView, toneView } from "./block-views";

/*
 * The blocks Markdown has no word for. Each is saved as Markdown that still reads as text anywhere else:
 *   > [!focus blue]           a quote whose first line names the block, for focus, block, toggle, caption and rule
 *   [Title](url "pace:page")  a link on its own line, for page, card, link and file
 *   ```sketch                 a code fence holding the strokes
 */
type Md = { type: string; value?: string; lang?: string | null; url?: string; title?: string | null; children?: Md[]; [k: string]: unknown };

export const TONES = ["grey", "red", "amber", "green", "blue", "purple"] as const;
export const RULES = ["hairline", "light", "strong", "page"] as const;
const EMBEDS = ["page", "card", "link", "file"];
const MARK = /^\[!(focus|block|toggle|caption|rule)(?: ([a-z]+))?\]$/;

const text = (n: Md): string => n.value ?? (n.children ?? []).map(text).join("");

function read(node: Md): Md {
  if (node.type === "blockquote" && node.children?.[0]?.type === "paragraph" && node.children[0].children?.length === 1) {
    const m = MARK.exec(text(node.children[0]).trim());
    if (m) {
      const [, kind, arg = ""] = m;
      const rest = node.children.slice(1).map(read);
      if (kind === "rule") return { type: "paceRule", kind: (RULES as readonly string[]).includes(arg) ? arg : "light" };
      if (kind === "caption") return { type: "paceCaption", children: rest[0]?.children ?? [] };
      const children = rest.length ? rest : [{ type: "paragraph", children: [] }];
      if (kind === "toggle") return { type: "paceToggle", open: arg === "open", children };
      return { type: "paceCallout", kind, tone: (TONES as readonly string[]).includes(arg) ? arg : "grey", children };
    }
  }
  if (node.type === "paragraph" && node.children?.length === 1 && node.children[0].type === "link") {
    const link = node.children[0];
    const kind = link.title?.startsWith("pace:") ? link.title.slice(5) : "";
    if (EMBEDS.includes(kind)) return { type: "paceEmbed", kind, href: link.url ?? "", title: text(link) };
  }
  if (node.type === "code" && node.lang === "sketch") return { type: "paceSketch", strokes: node.value ?? "" };
  if (node.children) node.children = node.children.map(read);
  return node;
}

const remarkBlocks = $remark("paceBlocks", () => () => (tree) => void read(tree as unknown as Md));

const str = (v: unknown) => (typeof v === "string" ? v : "");

const callout = $nodeSchema("pace_callout", () => ({
  content: "block+",
  group: "block",
  defining: true,
  attrs: { kind: { default: "focus" }, tone: { default: "grey" } },
  parseDOM: [{ tag: "div[data-pace=callout]", getAttrs: (d) => ({ kind: d.dataset.kind, tone: d.dataset.tone }) }],
  toDOM: (n) => ["div", { "data-pace": "callout", "data-kind": n.attrs.kind, "data-tone": n.attrs.tone }, 0],
  parseMarkdown: { match: (n) => n.type === "paceCallout", runner: (s, n, t) => void s.openNode(t, { kind: str(n.kind), tone: str(n.tone) }).next(n.children).closeNode() },
  toMarkdown: { match: (n) => n.type.name === "pace_callout", runner: (s, n) => void s.openNode("blockquote").addNode("html", undefined, `[!${n.attrs.kind} ${n.attrs.tone}]`).next(n.content).closeNode() },
}));

const toggle = $nodeSchema("pace_toggle", () => ({
  content: "block+",
  group: "block",
  defining: true,
  attrs: { open: { default: true } },
  parseDOM: [{ tag: "div[data-pace=toggle]", getAttrs: (d) => ({ open: d.dataset.open === "true" }) }],
  toDOM: (n) => ["div", { "data-pace": "toggle", "data-open": String(n.attrs.open) }, 0],
  parseMarkdown: { match: (n) => n.type === "paceToggle", runner: (s, n, t) => void s.openNode(t, { open: Boolean(n.open) }).next(n.children).closeNode() },
  toMarkdown: { match: (n) => n.type.name === "pace_toggle", runner: (s, n) => void s.openNode("blockquote").addNode("html", undefined, n.attrs.open ? "[!toggle open]" : "[!toggle]").next(n.content).closeNode() },
}));

const caption = $nodeSchema("pace_caption", () => ({
  content: "inline*",
  group: "block",
  defining: true,
  parseDOM: [{ tag: "p[data-pace=caption]", priority: 60 }],
  toDOM: () => ["p", { "data-pace": "caption" }, 0],
  parseMarkdown: { match: (n) => n.type === "paceCaption", runner: (s, n, t) => void s.openNode(t).next(n.children).closeNode() },
  toMarkdown: {
    match: (n) => n.type.name === "pace_caption",
    runner: (s, n) => {
      s.openNode("blockquote").addNode("html", undefined, "[!caption]");
      if (n.content.size) s.openNode("paragraph").next(n.content).closeNode();
      s.closeNode();
    },
  },
}));

const rule = $nodeSchema("pace_rule", () => ({
  group: "block",
  atom: true,
  attrs: { kind: { default: "light" } },
  parseDOM: [{ tag: "div[data-pace=rule]", getAttrs: (d) => ({ kind: d.dataset.kind }) }],
  toDOM: (n) => ["div", { "data-pace": "rule", "data-kind": n.attrs.kind, role: "separator" }],
  parseMarkdown: { match: (n) => n.type === "paceRule", runner: (s, n, t) => void s.addNode(t, { kind: str(n.kind) }) },
  toMarkdown: { match: (n) => n.type.name === "pace_rule", runner: (s, n) => void s.openNode("blockquote").addNode("html", undefined, `[!rule ${n.attrs.kind}]`).closeNode() },
}));

const embed = $nodeSchema("pace_embed", () => ({
  group: "block",
  atom: true,
  draggable: true,
  attrs: { kind: { default: "link" }, href: { default: "" }, title: { default: "" } },
  parseDOM: [{ tag: "div[data-pace=embed]", getAttrs: (d) => ({ kind: d.dataset.kind, href: d.dataset.href, title: d.dataset.title }) }],
  toDOM: (n) => ["div", { "data-pace": "embed", "data-kind": n.attrs.kind, "data-href": n.attrs.href, "data-title": n.attrs.title }, n.attrs.title],
  parseMarkdown: { match: (n) => n.type === "paceEmbed", runner: (s, n, t) => void s.addNode(t, { kind: str(n.kind), href: str(n.href), title: str(n.title) }) },
  toMarkdown: {
    match: (n) => n.type.name === "pace_embed",
    runner: (s, n) => void s.addNode("paragraph", [{ type: "link", url: n.attrs.href, title: `pace:${n.attrs.kind}`, children: [{ type: "text", value: n.attrs.title || "Untitled" }] }] as never),
  },
}));

const sketch = $nodeSchema("pace_sketch", () => ({
  group: "block",
  atom: true,
  attrs: { strokes: { default: "" } },
  parseDOM: [{ tag: "div[data-pace=sketch]", getAttrs: (d) => ({ strokes: d.dataset.strokes }) }],
  toDOM: (n) => ["div", { "data-pace": "sketch", "data-strokes": n.attrs.strokes }],
  parseMarkdown: { match: (n) => n.type === "paceSketch", runner: (s, n, t) => void s.addNode(t, { strokes: str(n.strokes) }) },
  toMarkdown: { match: (n) => n.type.name === "pace_sketch", runner: (s, n) => void s.addNode("code", undefined, n.attrs.strokes, { lang: "sketch" }) },
}));

/** Enter in a closed toggle's heading opens it first, so the new line is never typed out of sight. */
const openOnEnter = $prose(
  () =>
    new Plugin({
      props: {
        handleDOMEvents: {
          keydown(view, e) {
            if (e.key !== "Enter" || e.shiftKey || e.isComposing) return false;
            const { $from } = view.state.selection;
            for (let d = $from.depth; d > 0; d--) {
              const n = $from.node(d);
              if (n.type.name !== "pace_toggle" || n.attrs.open) continue;
              view.dispatch(view.state.tr.setNodeMarkup($from.before(d), undefined, { ...n.attrs, open: true }));
            }
            return false;
          },
        },
      },
    }),
);

export const noteBlocks = (bridge: Bridge) =>
  [
    remarkBlocks,
    callout,
    toggle,
    caption,
    rule,
    embed,
    sketch,
    openOnEnter,
    $view(callout.node, () => toneView),
    $view(toggle.node, () => toggleView),
    $view(embed.node, () => embedView(bridge)),
    $view(sketch.node, () => sketchView),
  ].flat();

/** Swaps the line the slash menu was opened on for a new block, and puts the cursor in it when it holds text. */
export function insertBlock(ctx: Ctx, name: string, attrs: Record<string, unknown> = {}) {
  ctx.get(commandsCtx).call(clearTextInCurrentBlockCommand.key);
  const view = ctx.get(editorViewCtx);
  const { schema, selection, tr } = view.state;
  const type = schema.nodes[name];
  const { $from } = selection;
  if (!type || !$from.depth) return;
  const node = type.createAndFill(attrs) as PmNode | null;
  if (!node) return;
  const at = $from.before();
  const line = schema.nodes.paragraph.create();
  const index = $from.index(-1);
  // A list item has to start with a line of text, so there the block goes under it instead.
  if ($from.node(-1).canReplaceWith(index, index + 1, type)) tr.replaceWith(at, $from.after(), node.isAtom ? [node, line] : node);
  else tr.insert($from.after(), node);
  tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(node.isAtom ? at + node.nodeSize + 1 : at + 1, tr.doc.content.size))));
  view.dispatch(tr.scrollIntoView());
  view.focus();
}
