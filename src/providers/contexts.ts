"use client";

import { createContext } from "react";
import type { AuthState, TicketsState } from "@/lib/contracts";

export const AuthContext = createContext<AuthState | null>(null);
export const TicketsContext = createContext<TicketsState | null>(null);

/** Internal: who is signed in, for the tickets provider. Not part of the public contract. */
export interface SessionUser {
  userId: string | null;
  /** Local state goes to guest at once (a request proved the session is gone). */
  dropSession(): void;
  /** True if the server still sees a session. A failed check counts as "yes". */
  hasSession(): Promise<boolean>;
}

export const SessionUserContext = createContext<SessionUser>({
  userId: null,
  dropSession: () => undefined,
  hasSession: async () => false,
});
