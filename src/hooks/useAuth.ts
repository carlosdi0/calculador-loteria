"use client";

import { use } from "react";
import type { AuthState } from "@/lib/contracts";
import { AuthContext } from "@/providers/contexts";

export function useAuth(): AuthState {
  const state = use(AuthContext);
  if (!state) throw new Error("useAuth must be used inside <AppProviders>");
  return state;
}
