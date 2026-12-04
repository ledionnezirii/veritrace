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
      <header className="passport-band px-5 pb-10 pt-4 text-white">
        <div className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <Link href="/">
              <Logo light />
            </Link>
            <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-[0.7rem] text-white/75">Independent verifier</span>
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">Verify any battery passport</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/75">
            This page does not use the VERITRACE database. It reads the record from the Compellio Registry, recomputes its fingerprint in your browser, and
            compares it with the checksum held by the record&apos;s smart contract.
          </p>
        </div>
      </header>
      <main className="mx-auto -mt-5 max-w-3xl px-4">
        <IndependentVerifier key={initial} initial={initial} />
      </main>
    </div>
  );
}
