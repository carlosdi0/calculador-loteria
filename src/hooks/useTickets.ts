"use client";

import { use } from "react";
import type { TicketsState } from "@/lib/contracts";
import { TicketsContext } from "@/providers/contexts";

export function useTickets(): TicketsState {
  const state = use(TicketsContext);
  if (!state) throw new Error("useTickets must be used inside <AppProviders>");
  return state;
}
