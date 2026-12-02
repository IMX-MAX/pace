import { auth } from "@/lib/auth/server";

type Handlers = ReturnType<typeof auth.handler>;
type Args = Parameters<Handlers["GET"]>;

const route = (method: keyof Handlers) => (...args: Args) => auth.handler()[method](...args);

export const GET = route("GET");
export const POST = route("POST");
export const PUT = route("PUT");
export const DELETE = route("DELETE");
export const PATCH = route("PATCH");
