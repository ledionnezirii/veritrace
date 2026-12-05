"use client";
// Console navigation: a sidebar on desktop, a scrollable row under the top bar on small screens.
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {d}
  </svg>
);

const ICONS = {
  dashboard: icon(
    <>
      <rect x="3" y="3" width="7.5" height="9" rx="1.8" />
      <rect x="13.5" y="3" width="7.5" height="5.5" rx="1.8" />
      <rect x="13.5" y="11.5" width="7.5" height="9.5" rx="1.8" />
      <rect x="3" y="15" width="7.5" height="6" rx="1.8" />
    </>,
  ),
  register: icon(
    <>
      <rect x="2.5" y="6.5" width="16" height="11" rx="2.2" />
      <path d="M21.5 10.5v3" />
      <path d="M10.5 9.5v5M8 12h5" />
    </>,
  ),
  verify: icon(
    <>
      <path d="M12 2.8l7.5 3v5.6c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V5.8z" />
      <path d="M8.6 12l2.4 2.4 4.4-4.6" />
    </>,
  ),
};

function useItems(canRegister: boolean) {
  const path = usePathname();
  return [
    { href: "/", label: "Dashboard", icon: ICONS.dashboard, active: path === "/" || (path.startsWith("/batteries/") && path !== "/batteries/new") },
    ...(canRegister ? [{ href: "/batteries/new", label: "Register battery", icon: ICONS.register, active: path === "/batteries/new" }] : []),
    { href: "/verify", label: "Verify a passport", icon: ICONS.verify, active: path.startsWith("/verify") },
  ];
}

export function SideNav({ canRegister }: { canRegister: boolean }) {
  const items = useItems(canRegister);
  return (
    <nav className="grid gap-1 text-sm" aria-label="Main">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2.5 font-semibold transition-colors ${
            i.active ? "bg-brand text-white shadow-[0_4px_12px_-4px_rgba(53,99,233,0.6)]" : "text-ink-2 hover:bg-paper hover:text-ink"
          }`}
        >
          {i.icon}
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function TopNav({ canRegister }: { canRegister: boolean }) {
  const items = useItems(canRegister);
  return (
    <nav className="-mx-1 flex gap-1 overflow-x-auto text-sm" aria-label="Main">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 font-semibold ${i.active ? "bg-brand-soft text-brand" : "text-ink-2 hover:bg-paper"}`}
        >
          {i.icon}
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
