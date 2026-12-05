import Link from "next/link";
import { RegisterForm } from "@/components/forms";
import { currentOrg } from "@/lib/server";

export default async function NewBattery() {
  const org = await currentOrg();
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <nav
        className="flex items-center gap-2 text-sm text-muted"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="hover:text-ink">
          Dashboard
        </Link>
        <span aria-hidden>/</span>
        <span className="text-ink-2">Register battery</span>
      </nav>
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Register a new battery
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Creates the battery&apos;s digital identity and registers its first
          passport version as a TAR in the Compellio Registry.
        </p>
      </div>
      {org.role === "manufacturer" ? (
        <RegisterForm orgName={org.name} />
      ) : (
        <p className="shadow-card rounded-2xl border border-line bg-card p-5 text-sm text-ink-2">
          Only a battery manufacturer can register a new battery. Switch to Demo
          Cells GmbH in the top bar.
        </p>
      )}
    </div>
  );
}
