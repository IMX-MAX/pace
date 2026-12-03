import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { BlockEditFeatureConfig } from "@milkdown/crepe/feature/block-edit";
import {
  IconCode, IconGripVertical, IconH1, IconH2, IconH3, IconList, IconListCheck, IconListNumbers,
  IconPlus, IconQuote, IconSeparatorHorizontal, IconTable, IconTypography, type Icon,
} from "@/lib/icons";

/* Crepe takes icons as SVG strings, so the app's Tabler icons are rendered once to markup. */
const svg = (I: Icon) => renderToStaticMarkup(createElement(I, { size: 16, stroke: 1.75, "aria-hidden": true }));
const item = (label: string, I: Icon) => ({ label, icon: svg(I) });

/** Slash menu and block handle in Pace's icons and words. Headings stop at 3, as notes rarely need more. */
export function blockEditConfig(): BlockEditFeatureConfig {
  return {
    handleAddIcon: svg(IconPlus),
    handleDragIcon: svg(IconGripVertical),
    textGroup: {
      label: "Basic",
      text: item("Text", IconTypography),
      h1: item("Heading 1", IconH1),
      h2: item("Heading 2", IconH2),
      h3: item("Heading 3", IconH3),
      h4: null,
      h5: null,
      h6: null,
      quote: item("Quote", IconQuote),
      divider: item("Divider", IconSeparatorHorizontal),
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
      codeBlock: item("Code block", IconCode),
      table: item("Table", IconTable),
      math: null,
    },
  };
}
