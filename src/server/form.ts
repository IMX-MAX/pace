import { isIconKey } from "@/content/icons";
import { MAX_CENTS, parseCents } from "@/lib/money";
import { UserError } from "./result";

type TextOpts = { label: string; required?: boolean; max?: number };

export function text(form: FormData, name: string, { label, required = false, max = 500 }: TextOpts): string | null {
  const value = String(form.get(name) ?? "").trim();
  if (!value) {
    if (required) throw new UserError(`Add ${label}.`);
    return null;
  }
  if (value.length > max) throw new UserError(`${capital(label)} is too long (${max} characters max).`);
  return value;
}

export function requiredText(form: FormData, name: string, opts: Omit<TextOpts, "required">): string {
  return text(form, name, { ...opts, required: true })!;
}

export function money(form: FormData, name: string, { label, allowNegative = false }: { label: string; allowNegative?: boolean }): number {
  const value = parseCents(String(form.get(name) ?? ""));
  if (value === null) throw new UserError(`${capital(label)} needs to be a dollar amount.`);
  if (!allowNegative && value < 0) throw new UserError(`${capital(label)} can't be negative.`);
  if (Math.abs(value) > MAX_CENTS) throw new UserError(`${capital(label)} looks too large.`);
  return value;
}

export function int(form: FormData, name: string, { label, min = -365, max = 365 }: { label: string; min?: number; max?: number }): number {
  const raw = String(form.get(name) ?? "").trim() || "0";
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) throw new UserError(`${capital(label)} needs to be a whole number between ${min} and ${max}.`);
  return value;
}

export function day(form: FormData, name: string, { label, required = false }: { label: string; required?: boolean }): string | null {
  const value = String(form.get(name) ?? "").trim();
  if (!value) {
    if (required) throw new UserError(`Pick ${label}.`);
    return null;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) throw new UserError(`${capital(label)} isn't a valid date.`);
  return value;
}

export function oneOf<T extends string>(form: FormData, name: string, options: readonly T[], label: string): T {
  const value = String(form.get(name) ?? "");
  if (!options.includes(value as T)) throw new UserError(`Pick ${label}.`);
  return value as T;
}

export function uuid(form: FormData, name: string): string | null {
  const value = String(form.get(name) ?? "").trim();
  if (!value) return null;
  if (!/^[0-9a-f-]{36}$/i.test(value)) throw new UserError("That item no longer exists. Refresh and try again.");
  return value;
}

const capital = (s: string) => s.replace(/^(a |an |the )/, "").replace(/^\w/, (c) => c.toUpperCase());

/** An icon key from the picker, or null if it's empty or not one we offer. */
export function pickIcon(form: FormData): string | null {
  const v = form.get("icon");
  return isIconKey(v) ? v : null;
}
