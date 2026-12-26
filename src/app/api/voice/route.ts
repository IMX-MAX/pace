import { completeJson, type Part } from "@/server/ai/mistral";
import { quoteLines } from "@/server/ai/propose";
import { answer, sameSite } from "@/server/ai/request";
import { metered } from "@/server/ai/usage";
import type { SpokenLine } from "@/lib/spoken-lines";
import { UserError } from "@/server/result";
import { memberForAction } from "@/server/session";

export const maxDuration = 120;
const MAX = 4 * 1024 * 1024;

const RULES = `You turn a renovation contractor's spoken walkthrough into quote lines. Reply with only JSON: {"said": string, "lines": [{"description": string, "quantity": number, "unit": string, "unit_price": number or null}]}.
"said" is what they said, tidied, with words the recording got wrong fixed from the trade ("demo", not "memo"; "pot lights", not "spotlights").
Never invent work or a price. No price said means null. "Six at 150 each" is quantity 6 and unit_price 150. "Six for 900" is 900 in total, so 150 each. A lump sum is quantity 1.
Units are "sq ft", "lf", "ft", "hr", "day", "sheet", or "" for things you count.
Descriptions are short and written the way a client would read them on a quote. If nothing was said about work, "lines" is empty.`;

/** A recording, or typed words, in; quote lines to check out. The recording isn't kept. */
export async function POST(req: Request) {
  return answer<{ said: string; lines: SpokenLine[] }>("voice", async () => {
    sameSite(req);
    const { org } = await memberForAction();
    const form = await req.formData().catch(() => null);
    const audio = form?.get("audio");
    const typed = String(form?.get("text") ?? "").trim().slice(0, 4000);
    let say: Part[];
    if (audio instanceof File && audio.size) {
      if (audio.size > MAX) throw new UserError("That recording is too long. Try a few minutes at a time.");
      say = [{ type: "input_audio", input_audio: Buffer.from(await audio.arrayBuffer()).toString("base64") }];
    } else if (typed) say = [{ type: "text", text: typed }];
    else throw new UserError("Say or type at least one item.");
    const { data } = await metered(org.id, "voice", async (took) => {
      const out = await completeJson([{ role: "system", content: RULES }, { role: "user", content: say }]);
      took(out.audioSeconds / 60);
      return out;
    });
    return {
      said: typeof data.said === "string" ? data.said.slice(0, 4000) : typed,
      lines: quoteLines(data.lines).map((l) => ({ description: l.description, quantity: String(l.quantity), unit: l.unit, price: l.unitPriceCents ? (l.unitPriceCents / 100).toFixed(2).replace(/\.00$/, "") : "" })),
    };
  });
}
