"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  home: "M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1v-8.5Z",
  ticket:
    "M4 5h16a1 1 0 0 1 1 1v3.5a2.5 2.5 0 0 0 0 5V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-3.5a2.5 2.5 0 0 0 0-5V6a1 1 0 0 1 1-1Zm10 2.5v9",
  person: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7.5 8.5a7.5 7.5 0 0 1 15 0",
} as const;

const ITEMS = [
  { href: "/", label: "Inicio", icon: ICONS.home },
  { href: "/numeros", label: "Mis números", icon: ICONS.ticket },
  { href: "/cuenta", label: "Mi cuenta", icon: ICONS.person },
] as const;

/** One nav for both sizes: a bar at the bottom on a phone, links in the header on a wide screen. */
export function MainNav() {
  const pathname = usePathname();

  return (
    <nav className="menu" aria-label="Secciones">
      {ITEMS.map(({ href, label, icon }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={icon} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
