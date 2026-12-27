export type Person = { id: string; name: string };
export type Piece = { text: string; person?: Person };

const firstName = (p: Person) => p.name.trim().split(/\s+/)[0];

/** What to type to tag someone: their first name, or the whole name when two people share it. */
export const handleFor = (p: Person, people: Person[]) => (people.some((o) => o.id !== p.id && firstName(o).toLowerCase() === firstName(p).toLowerCase()) ? p.name.trim() : firstName(p));

/** Splits a message into words and tags. "@Sam" and "@Sam Lee" both find Sam Lee; "sam@example.com" doesn't. */
export function readMentions(body: string, people: Person[]): Piece[] {
  const names = people
    .flatMap((person) => [...new Set([person.name.trim(), handleFor(person, people)])].filter(Boolean).map((name) => ({ name: name.toLowerCase(), person })))
    .sort((a, b) => b.name.length - a.name.length);
  const low = body.toLowerCase();
  const out: Piece[] = [];
  let from = 0;
  for (let at = body.indexOf("@"); at !== -1; at = body.indexOf("@", at + 1)) {
    if (at > 0 && /[\p{L}\p{N}._%+-]/u.test(body[at - 1])) continue;
    const hit = names.find((n) => low.startsWith(n.name, at + 1) && !/[\p{L}\p{N}]/u.test(body[at + 1 + n.name.length] ?? " "));
    if (!hit) continue;
    if (at > from) out.push({ text: body.slice(from, at) });
    from = at + 1 + hit.name.length;
    out.push({ text: body.slice(at, from), person: hit.person });
  }
  if (from < body.length) out.push({ text: body.slice(from) });
  return out;
}
