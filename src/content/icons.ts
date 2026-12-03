import {
  IconBath, IconBolt, IconBrush, IconBuildingWarehouse, IconCalendarEvent, IconDoor, IconDroplet, IconFence, IconFlame,
  IconHammer, IconHome, IconLamp, IconLayoutGrid, IconPaint, IconPlant2, IconQuestionMark, IconRuler2,
  IconSofa, IconStairs, IconTools, IconToolsKitchen2, IconTrees, IconTruck, IconWall, IconWindow, type Icon,
} from "@/lib/icons";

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

/** Any Tabler outline icon can be stored as `tabler:<Name>`, e.g. `tabler:HomeEdit`. Older `solar:<Name>` keys still resolve to the Tabler icon of the same name. */
const SET_KEY = /^(tabler|solar):[A-Z][A-Za-z0-9]{1,60}$/;

export const isIconKey = (v: unknown): v is string => typeof v === "string" && (v in PICKABLE_ICONS || SET_KEY.test(v));

export const tablerName = (key: string) => (SET_KEY.test(key) ? `Icon${key.slice(key.indexOf(":") + 1)}` : null);

/** Splits "HomeEdit2" into "home edit 2" for search and labels. */
export const iconLabel = (key: string) => key.replace(/^(tabler|solar):/, "").replace(/([a-z])([A-Z0-9])/g, "$1 $2").toLowerCase();
