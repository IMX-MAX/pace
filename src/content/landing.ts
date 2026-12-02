export const quoteStart = new Date(2026, 9, 27);

export type AddOn = { name: string; note: string; price: number; days: number; locked?: boolean; on?: boolean };

export const quoteItems: AddOn[] = [
  { name: "Demolition + haul-away", note: "Base scope", price: 3030, days: 5, locked: true },
  { name: "Rough-in electrical + plumbing", note: "Base scope", price: 6760, days: 9, locked: true },
  { name: "Shaker cabinets + laminate counters", note: "Base scope", price: 15828, days: 12, locked: true },
  { name: "Pot lights, kitchen + basement", note: "14 lights", price: 2310, days: 1, on: true },
  { name: "Quartz instead of laminate", note: "Calacatta-look, eased edge", price: 2850, days: 3 },
  { name: "Heated tile floor, kitchen", note: "Programmable thermostat", price: 1900, days: 2 },
  { name: "Basement LVP flooring", note: "640 sq ft", price: 4096, days: 2, on: true },
  { name: "Paint + trim package", note: "Walls, ceilings, doors", price: 4600, days: 3, on: true },
];

export const buildPhases: [name: string, date: string][] = [
  ["Demolition", "Oct 27"],
  ["Rough-in electrical + plumbing", "Nov 3"],
  ["City inspection", "Nov 12"],
  ["Drywall + mudding", "Nov 17"],
  ["Cabinets", "Dec 8"],
  ["Counters + backsplash", "Dec 11"],
  ["Flooring", "Dec 13"],
  ["Paint + trim", "Dec 16"],
  ["Final walkthrough", "Dec 19"],
];

export type Shot = { afterPhase: number; icon: "hammer" | "bolt" | "ruler" | "paint"; caption: string; date: string };

export const buildShots: Shot[] = [
  { afterPhase: 1, icon: "hammer", caption: "Uppers out", date: "Oct 28" },
  { afterPhase: 3, icon: "bolt", caption: "Inspection passed", date: "Nov 12" },
  { afterPhase: 5, icon: "ruler", caption: "Cabinets in", date: "Dec 9" },
  { afterPhase: 7, icon: "paint", caption: "Paint, kitchen", date: "Dec 16" },
];

export const quoteSectionsDemo: [name: string, amount: number][] = [
  ["Demolition", 3030],
  ["Electrical", 4570],
  ["Plumbing", 2190],
  ["Cabinets & counters", 15828],
  ["Flooring", 7141],
  ["Paint & finish", 4600],
];

export type DemoChange = { id: string; title: string; approvedOn: string; amount: number };

export const approvedChanges: DemoChange[] = [
  { id: "CO-1", title: "Upgrade counters to quartz", approvedOn: "Nov 15", amount: 2850 },
  { id: "CO-2", title: "Keep existing pantry door", approvedOn: "Nov 20", amount: -180 },
  { id: "CO-3", title: "Two extra outlets on the island", approvedOn: "Dec 2", amount: 420 },
];

export const trades = [
  ["home", "Kitchens"],
  ["droplet", "Bathrooms"],
  ["hammer", "Basements"],
  ["ruler", "Additions"],
  ["grid", "Flooring"],
  ["paint", "Painting"],
  ["bolt", "Electrical"],
  ["tool", "Decks + fences"],
] as const;
