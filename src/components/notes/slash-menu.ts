import type { Ctx } from "@milkdown/kit/ctx";
import type { BlockEditFeatureConfig } from "@milkdown/crepe/feature/block-edit";
import {
  IconCode, IconFile, IconFileText, IconFocus2, IconGripVertical, IconH1, IconH2, IconH3, IconH4, IconId, IconLink, IconList, IconListCheck, IconListNumbers,
  IconMathFunction, IconMinus, IconPageBreak, IconPlus, IconQuote, IconScribble, IconSeparatorHorizontal, IconSquareChevronDown, IconSquareRounded, IconTable, IconTextCaption, IconTypography, type Icon,
} from "@/lib/icons";
import { svg } from "./block-views";
import { insertBlock } from "./blocks";

/* Crepe takes icons as SVG strings, so the app's Tabler icons are rendered once to markup. */
const item = (label: string, I: Icon) => ({ label, icon: svg(I) });

/** Slash menu and block handle in Pace's icons, with the blocks and names people know from Craft. */
export function blockEditConfig(addPage: (ctx: Ctx, kind: "page" | "card") => void): BlockEditFeatureConfig {
  const put = (label: string, I: Icon, node: string, attrs?: Record<string, unknown>) => ({ ...item(label, I), onRun: (ctx: Ctx) => insertBlock(ctx, node, attrs) });
  return {
    handleAddIcon: svg(IconPlus),
    handleDragIcon: svg(IconGripVertical),
    textGroup: {
      label: "Text",
      text: item("Body", IconTypography),
      h1: item("Title", IconH1),
      h2: item("Subtitle", IconH2),
      h3: item("Heading", IconH3),
      h4: item("Strong", IconH4),
      h5: null,
      h6: null,
      quote: null,
      divider: null,
    },
    listGroup: {
      label: "Lists",
      bulletList: item("Bulleted list", IconList),
      orderedList: item("Numbered list", IconListNumbers),
      taskList: item("Checklist", IconListCheck),
    },
    advancedGroup: {
      label: "Insert",
      image: null,
      codeBlock: item("Code", IconCode),
      table: item("Table", IconTable),
      math: null,
    },
    buildMenu: (menu) => {
      menu.getGroup("text").addItem("caption", put("Caption", IconTextCaption, "pace_caption"));
      menu.getGroup("list").addItem("toggle", put("Toggle list", IconSquareChevronDown, "pace_toggle"));
      menu
        .getGroup("advanced")
        .addItem("formula", put("Formula", IconMathFunction, "code_block", { language: "LaTeX" }))
        .addItem("page", { ...item("Page", IconFileText), onRun: (ctx: Ctx) => addPage(ctx, "page") })
        .addItem("card", { ...item("Card", IconId), onRun: (ctx: Ctx) => addPage(ctx, "card") })
        .addItem("link", put("Link", IconLink, "pace_embed", { kind: "link" }))
        .addItem("file", put("File", IconFile, "pace_embed", { kind: "file" }))
        .addItem("sketch", put("Sketch", IconScribble, "pace_sketch"));
      menu
        .addGroup("style", "Style")
        .addItem("focus", put("Focus", IconFocus2, "pace_callout", { kind: "focus" }))
        .addItem("block", put("Block", IconSquareRounded, "pace_callout", { kind: "block" }))
        .addItem("quote", put("Quote", IconQuote, "blockquote"))
        .addItem("light", put("Light line", IconMinus, "pace_rule", { kind: "light" }))
        .addItem("hairline", put("Extra light line", IconMinus, "pace_rule", { kind: "hairline" }))
        .addItem("line", put("Regular line", IconMinus, "hr"))
        .addItem("strong", put("Strong line", IconSeparatorHorizontal, "pace_rule", { kind: "strong" }))
        .addItem("break", put("Page break", IconPageBreak, "pace_rule", { kind: "page" }));
    },
  };
}
