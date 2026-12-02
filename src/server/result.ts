import { unstable_rethrow } from "next/navigation";

export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

/** A message that is safe and useful to show the person who caused it. */
export class UserError extends Error {}

/** Runs an action body, turning failures into a result the form can render. */
export async function attempt<T>(label: string, fn: () => Promise<T>, message?: string): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await fn(), message };
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof UserError) return { ok: false, error: error.message };
    console.error(`[action] ${label} failed`, error);
    return { ok: false, error: "Something went wrong on our side. Please try again." };
  }
}
