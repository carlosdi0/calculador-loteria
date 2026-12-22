"use client";

import Link from "next/link";
import { AccountSection } from "./AccountSection";
import { InstallCard } from "./InstallApp";
import { Notices } from "./Notices";
import { Ready } from "./Ready";

export function AccountScreen() {
  return (
    <Ready screen="account">
      {() => (
        <>
          <Notices />
          <AccountSection />
          <InstallCard />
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
