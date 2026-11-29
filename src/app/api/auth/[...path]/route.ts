import { getAuth } from "@/lib/auth/server";
import { fail } from "@/lib/server/http";

type Handlers = ReturnType<NonNullable<ReturnType<typeof getAuth>>["handler"]>;
type Context = Parameters<Handlers["GET"]>[1];

let handlers: Handlers | null = null;

function resolve(): Handlers | null {
  const auth = getAuth();
  if (!auth) return null;
  handlers ??= auth.handler();
  return handlers;
}

function route(method: keyof Handlers) {
  return async (request: Request, context: Context): Promise<Response> => {
    const h = resolve();
    return h ? h[method](request, context) : fail("unavailable");
  };
}

export const GET = route("GET");
export const POST = route("POST");
export const PUT = route("PUT");
export const PATCH = route("PATCH");
export const DELETE = route("DELETE");
