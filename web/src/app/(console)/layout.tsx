import Link from "next/link";
import { Suspense } from "react";
import { OrgSwitcher } from "@/components/forms";
import { SideNav, TopNav } from "@/components/nav";
import {
  NetworkStatus,
  NetworkStatusSkeleton,
  YourWork,
} from "@/components/sidebar-panels";
import { Logo } from "@/components/ui";
import { CHAIN_NAMES, parseTarId } from "@/lib/chain";
import { ROLE_LABELS } from "@/lib/passport";
import { currentOrg, getProfileTarId, listOrgs } from "@/lib/server";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [orgs, org, profile] = await Promise.all([
    listOrgs(),
    currentOrg(),
    getProfileTarId(),
  ]);
  const chain = profile ? CHAIN_NAMES[parseTarId(profile).chainId] : null;
  const canRegister = org.role === "manufacturer";

  return (
    <div className="theme-soft min-h-screen lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <aside className="hidden border-r border-line bg-card lg:block">
        <div className="sticky top-0 flex h-screen flex-col overflow-y-auto px-4 py-6">
          <Link href="/" className="px-2" aria-label="VERITRACE EV home">
            <Logo size={26} />
          </Link>
          <div className="mt-9 px-3 pb-2 text-xs font-semibold text-muted">
            Menu
          </div>
          <SideNav canRegister={canRegister} />

          <div className="mt-8 px-3 pb-2 text-xs font-semibold text-muted">
            Your work
          </div>
          <YourWork org={org} />

          <div className="mt-auto space-y-3 pt-6">
            <Suspense fallback={<NetworkStatusSkeleton />}>
              <NetworkStatus />
            </Suspense>
            <div className="rounded-xl bg-paper p-4">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white"
                  aria-hidden
                >
                  {initials(org.name)}
                </span>
                <p className="min-w-0 text-xs leading-snug text-muted">
                  Signed in as{" "}
                  <span className="block truncate text-sm font-semibold text-ink">
                    {org.name}
                  </span>
                </p>
              </div>
              <div className="mt-3 text-xs text-ink-2">
                {ROLE_LABELS[org.role]}, {org.country}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <Link href="/" className="lg:hidden" aria-label="VERITRACE EV home">
              <Logo size={22} />
            </Link>
            <form
              action="/"
              role="search"
              className="relative hidden max-w-md flex-1 md:block"
            >
              <svg
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                name="q"
                type="search"
                placeholder="Search passport ID, model or operator"
                aria-label="Search passports"
                className="w-full rounded-lg border border-line bg-paper py-2.5 pl-10 pr-3 text-sm outline-none placeholder:text-muted focus:border-brand focus:bg-white focus:ring-3 focus:ring-brand-soft"
              />
            </form>
            <div className="ml-auto flex items-center gap-3">
              {chain && (
                <span
                  className="hidden items-center gap-2 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-ink-2 xl:inline-flex"
                  title="Blockchain the Compellio Registry anchors to"
                >
                  <span
                    className="h-2 w-2 rounded-full bg-chart-ok"
                    aria-hidden
                  />
                  {chain}
                </span>
              )}
              <OrgSwitcher orgs={orgs} current={org} />
            </div>
          </div>
          <div className="border-t border-line px-3 py-2 lg:hidden">
            <TopNav canRegister={canRegister} />
          </div>
        </header>
        <main className="mx-auto max-w-[1360px] px-4 py-7 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
