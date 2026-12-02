"use client";

import { createElement, useEffect, useState } from "react";
import { PICKABLE_ICONS, solarName } from "@/content/icons";
import { IconHomeFilled, type Icon } from "@/lib/icons";

type Catalog = Record<string, Icon>;
let catalog: Catalog | null = null;
let loading: Promise<Catalog> | null = null;

/** Loads the full Solar Linear set on first use, as its own chunk. */
export function loadSolar(): Promise<Catalog> {
  if (catalog) return Promise.resolve(catalog);
  loading ??= import("@solar-icons/react/linear").then((m) => (catalog = m as unknown as Catalog));
  return loading;
}

/** Resolves a stored key to a component: kit keys right away, Solar keys once the set has loaded. */
export function useIcon(key: string | null | undefined, fallback: Icon = IconHomeFilled): Icon {
  const solar = key ? solarName(key) : null;
  const [, bump] = useState(0);
  useEffect(() => {
    if (!solar || catalog) return;
    let alive = true;
    loadSolar().then(() => alive && bump((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [solar]);
  if (key && PICKABLE_ICONS[key]) return PICKABLE_ICONS[key];
  return (solar && catalog?.[solar]) || fallback;
}

/** Renders a stored icon key, falling back when it's empty or unknown. */
export function StoredIcon({ name, fallback, size = 16, className = "ti" }: { name: string | null | undefined; fallback?: Icon; size?: number; className?: string }) {
  return createElement(useIcon(name, fallback), { className, size, "aria-hidden": true });
}
