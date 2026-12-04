import Link from "next/link";
import { OrgSwitcher } from "@/components/forms";
import { ConsoleNav } from "@/components/nav";
import { DemoBanner, Logo } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/passport";
import { currentOrg, listOrgs } from "@/lib/server";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const [orgs, org] = await Promise.all([listOrgs(), currentOrg()]);
  return (
    <>
      <header className="bg-ink text-white">
        <div className="mx-auto flex min-h-14 max-w-6xl flex-wrap items-stretch gap-x-6 px-5">
          <Link href="/" className="flex items-center py-3" aria-label="VERITRACE EV home">
            <Logo light />
          </Link>
          <ConsoleNav canRegister={org.role === "manufacturer"} />
          <div className="ml-auto flex items-center gap-4 py-2.5">
            <div className="hidden text-right text-xs leading-tight lg:block">
              <div className="text-white/60">
                Signed in as <span className="font-semibold text-white">{org.name}</span>
              </div>
              <div className="text-white/50">
                {ROLE_LABELS[org.role]}, {org.country}
              </div>
            </div>
            <OrgSwitcher orgs={orgs} current={org} />
          </div>
        </div>
      </header>
      <DemoBanner />
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </>
  );
}
