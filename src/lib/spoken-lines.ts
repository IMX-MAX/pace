/* Turns "six pot lights at 150 each, demo the kitchen for 1800" into quote lines.
   Plain rules for now. The model takes over this step once it is connected, with the same shape coming back. */

export type SpokenLine = { description: string; quantity: string; unit: string; price: string };

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
const UNITS: [RegExp, string][] = [
  [/^(square feet|square foot|sq\.? ?ft\.?|sqft)\b/i, "sq ft"],
  [/^(linear feet|linear foot|lin\.? ?ft\.?|lf)\b/i, "lf"],
  [/^(feet|foot|ft)\b/i, "ft"],
  [/^(hours?|hrs?)\b/i, "hr"],
  [/^days?\b/i, "day"],
  [/^sheets?\b/i, "sheet"],
];
const PRICE = /\s+(?:(at|for|is|costs?|@)\s+)?\$?(\d[\d,]*(?:\.\d{1,2})?)\s*(?:dollars|bucks)?(\s+(?:each|apiece|a piece|per\b.*|an?\s+(?:square\s+|linear\s+)?(?:foot|hour|day|sheet|piece)))?$/i;
const money = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, "");

export function spokenLines(text: string): SpokenLine[] {
  return text
    .split(/[;\n]|,(?!\d{3}(?!\d))|\.(?=\s|$)|\s+then\s+/i)
    .map((part) => part.trim().replace(/^(and|then|also|plus)\s+/i, ""))
    .filter((part) => /[a-z]/i.test(part))
    .map((part) => {
      let rest = part;
      let quantity = 1;
      let unit = "";
      const priced = rest.match(PRICE);
      let each = priced ? Math.round(Number(priced[2].replace(/,/g, "")) * 100) : null;
      if (priced) rest = rest.slice(0, priced.index);

      const counted = rest.match(/^(\d+(?:\.\d+)?|[a-z]+)\s+/i);
      const n = counted && (WORDS[counted[1].toLowerCase()] ?? Number(counted[1]));
      if (counted && n) {
        quantity = n;
        rest = rest.slice(counted[0].length);
        const u = UNITS.find(([re]) => re.test(rest));
        if (u) {
          unit = u[1];
          rest = rest.replace(u[0], "").replace(/^\s*of\s+/i, "").trim();
        }
      }
      // "six lights for 900" is 900 altogether; "at 150" or "150 each" is per light.
      if (each !== null && quantity > 1 && priced![1]?.toLowerCase() === "for" && !priced![3]) {
        if (Number.isInteger(each / quantity)) each /= quantity;
        else {
          rest = `${quantity} ${unit ? `${unit} ` : ""}${rest}`;
          quantity = 1;
          unit = "";
        }
      }
      const description = rest.trim();
      return { description: (description.charAt(0).toUpperCase() + description.slice(1)).slice(0, 200), quantity: String(quantity), unit, price: each === null ? "" : money(each) };
    })
    .filter((l) => l.description);
}
