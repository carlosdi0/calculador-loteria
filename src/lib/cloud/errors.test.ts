import { describe, expect, it } from "vitest";
import { friendlyAuthError, friendlyDatabaseError } from "./errors";

describe("friendlyAuthError", () => {
  it("maps Better Auth codes without leaking raw text", () => {
    expect(friendlyAuthError({ code: "INVALID_OTP", message: "Invalid OTP", status: 400 })).toContain("código");
    expect(friendlyAuthError({ code: "OTP_EXPIRED", status: 400 })).toContain("código");
    expect(friendlyAuthError({ code: "TOO_MANY_ATTEMPTS", status: 403 })).toContain("demasiados");
    expect(friendlyAuthError({ status: 429, message: "slow down" })).toContain("demasiados");
    expect(friendlyAuthError(new TypeError("Failed to fetch"))).toContain("conexión");
    expect(friendlyAuthError({ code: "X", message: "pg 10.0.0.1" })).not.toContain("10.0.0.1");
  });
});

describe("friendlyDatabaseError", () => {
  it("maps PostgREST and SDK errors", () => {
    expect(friendlyDatabaseError({ code: "PGRST303", message: "JWT expired" })).toContain("sesión");
    expect(friendlyDatabaseError({ name: "AuthRequiredError", message: "x" })).toContain("sesión");
    expect(friendlyDatabaseError({ code: "P0001", message: "ticket_limit_reached" })).toContain("máximo");
  });
});

import { messageForApiCode } from "./errors";

describe("messageForApiCode", () => {
  it("maps our route codes and falls back to a generic message", () => {
    expect(messageForApiCode("limit")).toContain("máximo");
    expect(messageForApiCode("unauthenticated")).toContain("sesión");
    expect(messageForApiCode("whatever")).toContain("Ha ocurrido un error");
    expect(messageForApiCode(undefined)).toContain("Ha ocurrido un error");
  });
});
