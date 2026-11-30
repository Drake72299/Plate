"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "Today" },
  { href: "/meals", label: "Meals" },
  { href: "/workouts", label: "Workouts" },
  { href: "/goals", label: "Goals" },
];

export function AppNav() {
  const pathname = usePathname();

  return (
    <>
      <header className="topnav">
        <div className="brand">
          <div className="brand-mark">
            Pla<span>te</span>
          </div>
          <div className="brand-sub">fuel the work</div>
        </div>
        <nav className="nav-links" aria-label="Primary">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname === link.href ? "active" : undefined}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <nav className="mobile-nav" aria-label="Mobile">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={pathname === link.href ? "active" : undefined}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
