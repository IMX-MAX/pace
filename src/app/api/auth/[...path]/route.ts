import { allow, ipOf } from "@/server/limit";
import { auth } from "@/lib/auth/server";

type Handlers = ReturnType<typeof auth.handler>;
type Args = Parameters<Handlers["GET"]>;

const route = (method: keyof Handlers) => (...args: Args) => auth.handler()[method](...args);

export const GET = route("GET");
/** The app signs in through its own form, so many posts here from one place is someone guessing. */
export const POST: Handlers["POST"] = async (...args) => {
  if (!allow(`auth:${ipOf(args[0].headers)}`, 30, 10)) return Response.json({ message: "Too many tries. Wait a few minutes, then try again." }, { status: 429 });
  return route("POST")(...args);
};
export const PUT = route("PUT");
export const DELETE = route("DELETE");
export const PATCH = route("PATCH");
