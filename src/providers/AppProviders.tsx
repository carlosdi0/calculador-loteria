"use client";

import type { ReactNode } from "react";
// Loaded on every screen so the browser's install offer is never missed.
import "@/components/useInstall";
import { AuthProvider } from "./AuthProvider";
import { TicketsProvider } from "./TicketsProvider";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <TicketsProvider>{children}</TicketsProvider>
    </AuthProvider>
  );
}
