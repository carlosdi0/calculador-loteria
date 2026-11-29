import { StoreError } from "@/lib/tickets/store";
import { messageForApiCode, OFFLINE_MESSAGE } from "./errors";

/** A StoreError that remembers the HTTP status, so callers can react to a 401. */
export class ApiError extends StoreError {
  constructor(
    userMessage: string,
    readonly status: number,
  ) {
    super(userMessage);
    this.name = "ApiError";
  }
}

export interface ApiResponse {
  status: number;
  body: unknown;
}

/**
 * Calls one of our own routes. Network failures and error answers become a
 * StoreError with a Spanish message; callers that care about a specific status
 * (e.g. 404) pass it in `accept`.
 */
export async function callApi(
  path: string,
  init: { method?: string; json?: unknown; accept?: number[] } = {},
): Promise<ApiResponse> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: init.json === undefined ? undefined : { "Content-Type": "application/json" },
      body: init.json === undefined ? undefined : JSON.stringify(init.json),
    });
  } catch {
    throw new StoreError(OFFLINE_MESSAGE);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Non-JSON answer (e.g. a gateway error page): handled below by status.
  }
  if (response.ok || init.accept?.includes(response.status)) {
    return { status: response.status, body };
  }
  const code =
    typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
  throw new ApiError(messageForApiCode(typeof code === "string" ? code : undefined), response.status);
}

export function field<T>(body: unknown, key: string): T {
  if (typeof body === "object" && body !== null && key in body) {
    return (body as Record<string, T>)[key];
  }
  throw new StoreError(messageForApiCode(undefined));
}
