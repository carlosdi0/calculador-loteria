const GENERIC = "Ha ocurrido un error. Inténtalo de nuevo en un momento.";
const OFFLINE = "No hay conexión. Revisa internet e inténtalo de nuevo.";
const SESSION = "Tu sesión ha caducado. Vuelve a iniciar sesión.";

function text(error: unknown, key: string): string {
  if (typeof error !== "object" || error === null) return "";
  const value = (error as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
}

function status(error: unknown): number | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const value = (error as Record<string, unknown>).status;
  return typeof value === "number" ? value : undefined;
}

function isNetworkError(error: unknown): boolean {
  return /fetch|network|failed to load|offline/i.test(text(error, "message"));
}

/**
 * Friendly Spanish message for an error from the auth service. Better Auth
 * errors carry `{ code, message, status }` (codes like INVALID_OTP, OTP_EXPIRED,
 * TOO_MANY_ATTEMPTS); thrown errors are usually network failures.
 */
export function friendlyAuthError(error: unknown): string {
  const code = text(error, "code").toUpperCase();
  const message = text(error, "message");

  if (isNetworkError(error)) return OFFLINE;
  if (status(error) === 429 || code.includes("TOO_MANY") || code.includes("RATE_LIMIT")) {
    return "Has hecho demasiados intentos. Espera unos minutos e inténtalo de nuevo.";
  }
  if (code.includes("OTP") || /otp|code/i.test(message)) {
    return "El código no es correcto o ha caducado. Pide uno nuevo.";
  }
  if (code.includes("EMAIL") || code === "VALIDATION_ERROR") {
    return "Revisa el correo electrónico.";
  }
  if (code.includes("PROVIDER") || code.includes("SIGNUP") || code.includes("DISABLED")) {
    return "Esta forma de entrar no está disponible ahora mismo.";
  }
  return GENERIC;
}

/**
 * Friendly Spanish message for an error from the Data API (PostgREST shape:
 * `{ code, message, details, hint }`) or from the SDK's auth-required guard.
 */
export function friendlyDatabaseError(error: unknown): string {
  const code = text(error, "code");
  const message = text(error, "message");

  if (isNetworkError(error)) return OFFLINE;
  if (message.includes("ticket_limit_reached")) {
    return "Has llegado al máximo de décimos que se pueden guardar.";
  }
  if (code === "PGRST116") return "No hemos encontrado ese décimo.";
  if (
    text(error, "name") === "AuthRequiredError" ||
    code === "PGRST301" ||
    code === "PGRST303" ||
    /jwt/i.test(message) ||
    code === "42501"
  ) {
    return SESSION;
  }
  if (code === "23514" || code === "22P02") {
    return "Alguno de los datos del décimo no es válido.";
  }
  return GENERIC;
}

const CODE_MESSAGES: Record<string, string> = {
  unavailable: "Las cuentas no están disponibles ahora mismo.",
  unauthenticated: "Tu sesión ha caducado. Vuelve a iniciar sesión.",
  forbidden: "No se ha podido completar la operación. Recarga la página e inténtalo de nuevo.",
  invalid: "Alguno de los datos no es válido.",
  not_found: "No hemos encontrado ese elemento.",
  limit: "Has llegado al máximo de décimos que se pueden guardar.",
  too_large: "Hay demasiados datos para enviar de una vez.",
};

/** Spanish message for the stable `code` our own routes answer with. */
export function messageForApiCode(code: string | undefined): string {
  return (code && CODE_MESSAGES[code]) || GENERIC;
}

export const OFFLINE_MESSAGE = OFFLINE;
