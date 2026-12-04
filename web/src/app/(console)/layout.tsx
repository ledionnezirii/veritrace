import Link from "next/link";
import { OrgSwitcher } from "@/components/forms";
import { DemoBanner, Logo } from "@/components/ui";
import { ROLE_LABELS } from "@/lib/passport";
import { currentOrg, listOrgs } from "@/lib/server";

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const [orgs, org] = await Promise.all([listOrgs(), currentOrg()]);
  return (
    <>
      <header className="passport-band text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
          <Link href="/">
            <Logo light />
          </Link>
          <nav className="flex gap-4 text-sm text-white/75">
            <Link href="/" className="hover:text-white">
              Dashboard
            </Link>
            <Link href="/verify" className="hover:text-white">
              Verify
            </Link>
            {org.role === "manufacturer" && (
              <Link href="/batteries/new" className="hover:text-white">
                Register battery
              </Link>
            )}
          </nav>
          <div className="ml-auto">
            <OrgSwitcher orgs={orgs} current={org} />
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-5 pb-3 text-xs text-white/55">
          Signed in as <span className="text-white/85">{org.name}</span> · {ROLE_LABELS[org.role]} · {org.country}
        </div>
      </header>
      <DemoBanner />
      <main className="mx-auto max-w-6xl px-5 py-8">{children}</main>
    </>
  );
}
