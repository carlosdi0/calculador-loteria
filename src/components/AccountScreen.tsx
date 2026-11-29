"use client";

import Link from "next/link";
import { AccountSection } from "./AccountSection";
import { Notices } from "./Notices";
import { Ready } from "./Ready";

export function AccountScreen() {
  return (
    <Ready>
      {() => (
        <>
          <Notices />
          <AccountSection />
          <p className="centrado">
            <Link className="enlace-suelto" href="/privacidad">
              Qué guardamos y dónde
            </Link>
          </p>
        </>
      )}
    </Ready>
  );
}
