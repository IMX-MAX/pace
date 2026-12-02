/* Pace demo data + a tiny shared store. Both the contractor pages and the
   client link read the same record; approvals persist in localStorage and
   sync across open tabs through the storage event. */
(function () {
  const KEY = "pace-state-v1";
  const money = (n, sign = false) => `${sign && n > 0 ? "+" : n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 0 })}`;
  const days = (n) => (n === 0 ? "No schedule change" : `${n > 0 ? "+" : "−"}${Math.abs(n)} day${Math.abs(n) === 1 ? "" : "s"}`);

  const PROJECT = {
    id: "alvarez", name: "Kitchen + basement refresh", client: "Maria Alvarez", address: "41 Linden Ave, Toronto",
    contractor: "Northline Renovations", lead: "Sam Okafor", start: "Oct 27", finish: "Dec 19",
    quoteSentAt: "Oct 14, 2:10 PM", quoteApprovedAt: "Oct 16, 9:42 AM",
    sections: [
      { name: "Demolition", icon: "hammer", items: [["Remove upper + lower cabinets", 1, "job", 1450], ["Strip basement carpet + underlay", 640, "sq ft", 1.25], ["Haul-away + bin rental", 1, "job", 780]] },
      { name: "Electrical", icon: "bolt", items: [["Kitchen circuits to code (4 × 20A)", 4, "circuit", 410], ["Pot lights, kitchen + basement", 14, "light", 165], ["Under-cabinet LED strip", 1, "job", 620]] },
      { name: "Plumbing", icon: "droplet", items: [["Relocate sink 18 in. to window", 1, "job", 1850], ["Dishwasher + fridge water line", 1, "job", 340]] },
      { name: "Cabinets & counters", icon: "ruler", items: [["Shaker cabinets, supply + install", 22, "lin ft", 640], ["Laminate countertop", 46, "sq ft", 38]] },
      { name: "Flooring", icon: "layout-grid", items: [["LVP flooring, basement", 640, "sq ft", 6.4], ["Kitchen porcelain tile", 210, "sq ft", 14.5]] },
      { name: "Paint & finish", icon: "paint", items: [["Walls + ceilings, 2 coats", 1, "job", 3200], ["Trim, baseboards, doors", 1, "job", 1400]] },
    ],
    phases: [
      ["Demolition", "Oct 27", "done"], ["Rough-in electrical + plumbing", "Nov 3", "done"], ["City inspection", "Nov 12", "done"],
      ["Drywall + mudding", "Nov 17", "active"], ["Cabinets", "Dec 8", "next"], ["Counters + backsplash", "Dec 11", "todo"],
      ["Flooring", "Dec 13", "todo"], ["Paint + trim", "Dec 16", "todo"], ["Final walkthrough", "Dec 19", "todo"],
    ],
    changes: [
      { id: "CO-1", title: "Upgrade counters to quartz", detail: "Swap 46 sq ft laminate for Calacatta-look quartz, eased edge, undermount sink cut-out.", amount: 2850, days: 3, status: "approved", sentAt: "Nov 14, 4:05 PM", at: "Nov 15, 8:31 AM" },
      { id: "CO-2", title: "Keep existing pantry door", detail: "Client keeps the original pantry door; remove new door supply + install.", amount: -180, days: 0, status: "approved", sentAt: "Nov 20, 11:12 AM", at: "Nov 20, 6:48 PM" },
      { id: "CO-3", title: "Two extra outlets on the island", detail: "Add 2 × 20A GFCI outlets to the island end panel. Includes a new circuit from the panel and the permit amendment.", amount: 420, days: 1, status: "pending", sentAt: "Nov 30, 3:20 PM" },
    ],
    decisions: [
      { id: "D-1", title: "Approve two extra island outlets", blocks: "Cabinets", due: "Dec 3", change: "CO-3" },
      { id: "D-2", title: "Pick a grout color", blocks: "Flooring", due: "Dec 9", options: ["Bright white", "Warm grey", "Charcoal"] },
    ],
    photos: [["Demo day — uppers out", "Oct 27", 1], ["Sink moved to window", "Nov 6", 2], ["Inspection passed", "Nov 12", 3], ["Drywall up, basement", "Nov 21", 4], ["Mudding, kitchen", "Nov 28", 7]],
    private: {
      costs: [["Materials", 14820], ["Labour (212 h)", 13780], ["Subcontractors", 4200], ["Permits + bins", 1160]],
      receipts: [["Home Depot #4417", "Nov 26", 612.4], ["Ferguson plumbing", "Nov 5", 1380], ["City of Toronto permit", "Oct 21", 480]],
      notes: "Maria works from home Tue/Thu — keep saw work to mornings. Panel has room for 2 more breakers.",
    },
  };

  const JOBS = [
    { name: "Kitchen + basement refresh", client: "Maria Alvarez", stage: "Drywall", progress: 46, next: "Cabinets · Dec 8", flag: "Waiting on client", color: 1, href: "pace-project.html" },
    { name: "Primary bathroom", client: "Wei & Daniel Chen", stage: "Tile", progress: 71, next: "Fixtures · Dec 4", color: 3 },
    { name: "Basement apartment", client: "Priya Shah", stage: "Framing", progress: 22, next: "Inspection · Dec 6", flag: "Waiting on client", color: 7 },
    { name: "Back deck rebuild", client: "Tom Reilly", stage: "Final punch list", progress: 94, next: "Walkthrough · Dec 3", color: 4 },
  ];
  const QUOTES = [
    { name: "Laundry room + mudroom", client: "Amara Osei", amount: 18400, sent: "4 days ago", viewed: true },
    { name: "Attic bedroom conversion", client: "Luc Martin", amount: 64200, sent: "Yesterday", viewed: false },
  ];
  const WAITING = [
    { title: "Two extra island outlets", client: "Maria Alvarez", blocks: "Cabinets", waiting: "1 day", amount: 420 },
    { title: "Egress window size", client: "Priya Shah", blocks: "Inspection", waiting: "3 days" },
    { title: "Grout color", client: "Maria Alvarez", blocks: "Flooring", waiting: "Due Dec 9" },
  ];

  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  const stamp = () => new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  function changes() {
    const s = load();
    return [...PROJECT.changes, ...(s.added || [])].map((c) => ({ ...c, ...(s.status?.[c.id] || {}) }));
  }
  const quoteTotal = () => PROJECT.sections.reduce((a, s) => a + s.items.reduce((b, [, q, , p]) => b + q * p, 0), 0);
  function totals() {
    const cs = changes(), base = quoteTotal();
    const approved = cs.filter((c) => c.status === "approved");
    const pending = cs.filter((c) => c.status === "pending");
    return { base, approved, pending, extras: approved.reduce((a, c) => a + c.amount, 0), agreed: base + approved.reduce((a, c) => a + c.amount, 0),
      pendingAmount: pending.reduce((a, c) => a + c.amount, 0), days: approved.reduce((a, c) => a + c.days, 0) };
  }
  function setStatus(id, status) { const s = load(); s.status = { ...(s.status || {}), [id]: { status, at: stamp() } }; save(s); emit(); }
  function addChange(c) {
    const s = load(); const n = changes().length + 1;
    s.added = [...(s.added || []), { ...c, id: `CO-${n}`, status: "pending", sentAt: stamp() }]; save(s); emit(); return `CO-${n}`;
  }
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => fn());
  const onStorage = (e) => e.key === KEY && emit();
  window.addEventListener("storage", onStorage);
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function reset() { localStorage.removeItem(KEY); emit(); }

  window.Pace = { PROJECT, JOBS, QUOTES, WAITING, money, days, changes, totals, quoteTotal, setStatus, addChange, subscribe, reset,
    dispose: () => { listeners.clear(); window.removeEventListener("storage", onStorage); } };
})();
