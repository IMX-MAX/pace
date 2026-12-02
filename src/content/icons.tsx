import { createElement } from "react";
import {
  IconBath, IconBolt, IconBrush, IconBuildingWarehouse, IconCalendarEvent, IconDoor, IconDroplet, IconFence, IconFlame,
  IconHammer, IconHome, IconHomeFilled, IconLamp, IconLayoutGrid, IconPaint, IconPlant2, IconQuestionMark, IconRuler2,
  IconSofa, IconStairs, IconTools, IconToolsKitchen2, IconTrees, IconTruck, IconWall, IconWindow, type Icon,
} from "@tabler/icons-react";

/** Icons a contractor can assign to jobs, sections, phases, changes and decisions. Keys are stored in the database. */
export const PICKABLE_ICONS: Record<string, Icon> = {
  home: IconHome,
  kitchen: IconToolsKitchen2,
  bath: IconBath,
  living: IconSofa,
  stairs: IconStairs,
  wall: IconWall,
  window: IconWindow,
  door: IconDoor,
  floor: IconLayoutGrid,
  paint: IconPaint,
  brush: IconBrush,
  electrical: IconBolt,
  lighting: IconLamp,
  plumbing: IconDroplet,
  heating: IconFlame,
  hammer: IconHammer,
  tools: IconTools,
  measure: IconRuler2,
  demo: IconTruck,
  garage: IconBuildingWarehouse,
  fence: IconFence,
  yard: IconTrees,
  garden: IconPlant2,
  date: IconCalendarEvent,
  question: IconQuestionMark,
};

export type IconKey = keyof typeof PICKABLE_ICONS;

export const isIconKey = (v: unknown): v is IconKey => typeof v === "string" && v in PICKABLE_ICONS;

export function iconFor(key: string | null | undefined, fallback: Icon = IconHomeFilled): Icon {
  return (key && PICKABLE_ICONS[key]) || fallback;
}

/** Renders a stored icon key, falling back when it's empty or unknown. */
export function StoredIcon({ name, fallback, size = 16, className = "ti" }: { name: string | null | undefined; fallback?: Icon; size?: number; className?: string }) {
  return createElement(iconFor(name, fallback), { className, size, "aria-hidden": true });
}
