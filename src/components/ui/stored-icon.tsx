"use client";

import { createElement, useEffect, useState } from "react";
import { PICKABLE_ICONS, tablerName } from "@/content/icons";
import { IconHomeFilled, type Icon } from "@/lib/icons";

type Catalog = Record<string, Icon>;
let catalog: Catalog | null = null;
let loading: Promise<Catalog> | null = null;

/** Loads the full Tabler set on first use, as its own chunk. */
export function loadTabler(): Promise<Catalog> {
  if (catalog) return Promise.resolve(catalog);
  loading ??= import("@tabler/icons-react").then((m) => (catalog = m as unknown as Catalog));
  return loading;
}

/** Resolves a stored key to a component: kit keys right away, Tabler keys once the set has loaded. */
export function useIcon(key: string | null | undefined, fallback: Icon = IconHomeFilled): Icon {
  const full = key ? tablerName(key) : null;
  const [, bump] = useState(0);
  useEffect(() => {
    if (!full || catalog) return;
    let alive = true;
    loadTabler().then(() => alive && bump((n) => n + 1));
    return () => {
      alive = false;
    };
  }, [full]);
  if (key && PICKABLE_ICONS[key]) return PICKABLE_ICONS[key];
  return (full && catalog?.[full]) || fallback;
}

/** Renders a stored icon key, falling back when it's empty or unknown. */
export function StoredIcon({ name, fallback, size = 16, className = "ti" }: { name: string | null | undefined; fallback?: Icon; size?: number; className?: string }) {
  return createElement(useIcon(name, fallback), { className, size, "aria-hidden": true });
}
