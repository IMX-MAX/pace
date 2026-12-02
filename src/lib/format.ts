export function money(n: number, sign = false): string {
  const prefix = sign && n > 0 ? "+" : n < 0 ? "−" : "";
  return `${prefix}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
}

export function clockTime(date = new Date()): string {
  return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function shortDate(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
