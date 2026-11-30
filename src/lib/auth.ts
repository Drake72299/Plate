import {
  getIdentity,
  requireIdentity,
  type PersonIdentity,
} from "../../cursor/identity";

export type AppViewer = PersonIdentity;

export async function requireViewer(
  request: Request,
): Promise<AppViewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind === "key") {
    return Response.json(
      { error: "person_required" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return identity;
}

export async function optionalViewer(request: Request) {
  return getIdentity(request);
}

export function json(data: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json");
  headers.set("cache-control", "private, no-store");
  return new Response(JSON.stringify(data), { ...init, headers });
}
