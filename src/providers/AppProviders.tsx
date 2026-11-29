"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "./AuthProvider";
import { TicketsProvider } from "./TicketsProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <TicketsProvider>{children}</TicketsProvider>
    </AuthProvider>
  );
}
