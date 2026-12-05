import type { Metadata } from "next";
import { IndependentVerifier } from "@/components/independent";
import { listBatteries } from "@/lib/queries";

export const metadata: Metadata = {
  title: "Verify a battery passport · VERITRACE EV",
};

export default async function VerifyPage({
  searchParams,
}: PageProps<"/verify">) {
  const { id } = await searchParams;
  const initial = typeof id === "string" ? id : "";
  // Shortcuts only: the verification itself reads the Compellio Registry and the chain, never this list.
  const examples = (await listBatteries()).map((r) => ({
    id: r.passportId,
    status: r.payload.status,
  }));
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Verify a battery passport
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          Check any passport without trusting VERITRACE. The record is read from
          the Compellio Registry and checked against its smart contract, right
          in your browser.
        </p>
      </div>
      <IndependentVerifier
        key={initial}
        initial={initial}
        examples={examples}
      />
    </div>
  );
}
