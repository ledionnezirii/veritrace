"use client";
// Console navigation; marks the section you are in.
import Link from "next/link";
import { usePathname } from "next/navigation";

export function ConsoleNav({ canRegister }: { canRegister: boolean }) {
  const path = usePathname();
  const items = [
    { href: "/", label: "Passports", active: path === "/" || path.startsWith("/batteries/") && path !== "/batteries/new" },
    { href: "/verify", label: "Verify", active: path.startsWith("/verify") },
    ...(canRegister ? [{ href: "/batteries/new", label: "Register battery", active: path === "/batteries/new" }] : []),
  ];
  return (
    <nav className="flex items-stretch gap-1 text-sm">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.active ? "page" : undefined}
          className={`flex items-center border-b-2 px-2.5 font-medium ${i.active ? "border-white text-white" : "border-transparent text-white/65 hover:text-white"}`}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
