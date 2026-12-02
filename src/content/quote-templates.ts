/** Starter scopes for a new quote. Prices are left at zero so nothing goes out with a guess in it. */
export type QuoteTemplate = {
  id: string;
  label: string;
  hint: string;
  sections: { title: string; items: { description: string; quantity: number; unit: string }[] }[];
};

export const QUOTE_TEMPLATES: QuoteTemplate[] = [
  {
    id: "kitchen",
    label: "Kitchen",
    hint: "Demo, electrical, plumbing, cabinets, floors",
    sections: [
      { title: "Demolition", items: [{ description: "Remove cabinets, counters and flooring", quantity: 1, unit: "job" }, { description: "Disposal bin", quantity: 1, unit: "ea" }] },
      { title: "Electrical", items: [{ description: "Pot lights", quantity: 6, unit: "ea" }, { description: "Counter outlets (GFCI)", quantity: 4, unit: "ea" }] },
      { title: "Plumbing", items: [{ description: "Sink and dishwasher hookup", quantity: 1, unit: "job" }] },
      { title: "Cabinets & counters", items: [{ description: "Supply and install cabinets", quantity: 1, unit: "job" }, { description: "Quartz countertop", quantity: 38, unit: "sq ft" }] },
      { title: "Flooring", items: [{ description: "Supply and install tile", quantity: 180, unit: "sq ft" }] },
      { title: "Paint & finish", items: [{ description: "Walls and ceiling", quantity: 1, unit: "room" }] },
    ],
  },
  {
    id: "bathroom",
    label: "Bathroom",
    hint: "Demo, plumbing, tile, fixtures",
    sections: [
      { title: "Demolition", items: [{ description: "Remove tub, vanity and tile", quantity: 1, unit: "job" }] },
      { title: "Plumbing", items: [{ description: "Rough-in for shower and vanity", quantity: 1, unit: "job" }, { description: "Install toilet", quantity: 1, unit: "ea" }] },
      { title: "Tile & waterproofing", items: [{ description: "Shower membrane", quantity: 1, unit: "job" }, { description: "Wall and floor tile", quantity: 120, unit: "sq ft" }] },
      { title: "Fixtures", items: [{ description: "Vanity and mirror", quantity: 1, unit: "ea" }, { description: "Exhaust fan", quantity: 1, unit: "ea" }] },
    ],
  },
  {
    id: "basement",
    label: "Basement",
    hint: "Framing, electrical, drywall, flooring",
    sections: [
      { title: "Framing", items: [{ description: "Frame exterior and partition walls", quantity: 1, unit: "job" }] },
      { title: "Electrical", items: [{ description: "Outlets", quantity: 12, unit: "ea" }, { description: "Pot lights", quantity: 10, unit: "ea" }] },
      { title: "Insulation & drywall", items: [{ description: "Insulate exterior walls", quantity: 900, unit: "sq ft" }, { description: "Drywall, tape and mud", quantity: 1800, unit: "sq ft" }] },
      { title: "Flooring", items: [{ description: "Vinyl plank", quantity: 750, unit: "sq ft" }] },
    ],
  },
  { id: "blank", label: "Start blank", hint: "One empty section", sections: [{ title: "Scope of work", items: [] }] },
];

export const templateById = (id: string | null) => QUOTE_TEMPLATES.find((t) => t.id === id) ?? QUOTE_TEMPLATES.at(-1)!;
