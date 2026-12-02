import {
  IconBoltFilled,
  IconDropletFilled,
  IconHammer,
  IconHomeFilled,
  IconLayoutGridFilled,
  IconPaintFilled,
  IconRuler,
  IconTool,
} from "@tabler/icons-react";

const icons = {
  home: IconHomeFilled,
  droplet: IconDropletFilled,
  hammer: IconHammer,
  ruler: IconRuler,
  grid: IconLayoutGridFilled,
  paint: IconPaintFilled,
  bolt: IconBoltFilled,
  tool: IconTool,
};

export type TradeIconName = keyof typeof icons;

export function TradeIcon({ name, size = 16 }: { name: TradeIconName; size?: number }) {
  const Icon = icons[name];
  return <Icon className="ti" size={size} aria-hidden />;
}
