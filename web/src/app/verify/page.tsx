import type { Metadata } from "next";
import Link from "next/link";
import { IndependentVerifier } from "@/components/independent";
import { DemoBanner, Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Verify a battery passport · VERITRACE EV" };

export default async function VerifyPage({ searchParams }: PageProps<"/verify">) {
  const { id } = await searchParams;
  const initial = typeof id === "string" ? id : "";
  return (
    <div className="min-h-screen pb-16">
      <DemoBanner />
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" aria-label="VERITRACE EV home">
            <Logo light />
          </Link>
          <span className="text-xs text-white/60">Independent verifier</span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl space-y-4 px-4 pt-8">
        <h1 className="wide text-[1.75rem] font-extrabold leading-tight tracking-tight">Verify any battery passport</h1>
        <p className="max-w-[62ch] text-ink-2">
          This page does not use the VERITRACE database. It reads the record from the Compellio Registry, recomputes its fingerprint in your browser, and
          compares it with the checksum held by the record&apos;s smart contract.
        </p>
        <IndependentVerifier key={initial} initial={initial} />
      </main>
    </div>
  );
}
