/** Client link styling. Stored in organizations.prefs beside the feature switches; missing keys use the first option. */
export const BRAND_CHOICES = {
  brandHeader: { label: "Header", hint: "The top of the client link", options: [["art", "Street art"], ["band", "Colour band"], ["plain", "Plain"]] },
  brandTone: { label: "Page tone", hint: "The paper behind the cards", options: [["paper", "Paper"], ["white", "White"], ["warm", "Warm"], ["cool", "Cool"], ["tint", "Your colour"]] },
  brandCorners: { label: "Corners", hint: "Cards and buttons", options: [["soft", "Soft"], ["sharp", "Sharp"], ["round", "Round"]] },
  brandType: { label: "Headings", hint: "The lettering on titles", options: [["sans", "Sans"], ["serif", "Serif"], ["mono", "Mono"]] },
  brandButtons: { label: "Buttons", hint: "Approve and reply buttons", options: [["ink", "Ink"], ["color", "Your colour"]] },
} as const;

export type BrandKey = keyof typeof BRAND_CHOICES;
export type BrandStyle = Record<BrandKey, string> & { brandHeaderColor: string; brandTagline: string };

export const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export function readBrand(raw: Record<string, unknown> | null | undefined): BrandStyle {
  const choice = (key: BrandKey) => {
    const options = BRAND_CHOICES[key].options.map((o) => o[0] as string);
    const value = raw?.[key];
    return typeof value === "string" && options.includes(value) ? value : options[0];
  };
  const color = raw?.brandHeaderColor;
  const tagline = raw?.brandTagline;
  return {
    ...(Object.fromEntries((Object.keys(BRAND_CHOICES) as BrandKey[]).map((k) => [k, choice(k)])) as Record<BrandKey, string>),
    brandHeaderColor: typeof color === "string" && HEX_COLOR.test(color) ? color : "",
    brandTagline: typeof tagline === "string" ? tagline : "",
  };
}

/** Ink or white, whichever reads better on a background colour. */
export function readableOn(hex: string): string {
  if (!HEX_COLOR.test(hex)) return "#191918";
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  // Contrast against white versus against ink (#191918, luminance 0.0096).
  return 1.05 / (light + 0.05) > (light + 0.05) / 0.0596 ? "#ffffff" : "#191918";
}
