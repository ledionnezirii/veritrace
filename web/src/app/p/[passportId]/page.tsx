import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Insights, Lineage, Specs, Timeline } from "@/components/passport-view";
import { Card, CardHeader, DemoBanner, Logo, StatusBadge } from "@/components/ui";
import { VerifyPanel, VersionHistory } from "@/components/verify";
import { latestAssessment } from "@/lib/passport";
import { getBatteryByPassport, getVersions } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/p/[passportId]">): Promise<Metadata> {
  const { passportId } = await params;
  return { title: `${decodeURIComponent(passportId)} · VERITRACE EV passport` };
}

export default async function PublicPassport({ params }: PageProps<"/p/[passportId]">) {
  const { passportId } = await params;
  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) notFound();
  const p = row.payload;
  const versions = await getVersions(row.id);
  const soh = latestAssessment(p);
  const third = p.lifecycle_events.filter((e) => e.claim_type === "third_party_assessment").length;
  const orgs = new Set(p.lifecycle_events.map((e) => e.organisation.id)).size;

  return (
    <div className="min-h-screen pb-16">
      <DemoBanner />
      <header className="passport-band px-5 pb-20 pt-4 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Logo light />
          <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-[0.7rem] text-white/75">Public passport</span>
        </div>
      </header>

      <main className="mx-auto -mt-16 max-w-2xl space-y-5 px-4">
        <Card className="overflow-hidden shadow-[0_12px_40px_-20px_rgba(17,26,51,0.45)]">
          <div className="p-5">
            <div className="label">EV Battery Passport</div>
            <h1 className="mt-1 break-all font-mono text-xl font-semibold">{p.passport_id}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
              <StatusBadge status={p.status} />
              {p.battery.chemistry} · {p.battery.nominal_capacity_kwh} kWh · {p.battery.manufacturer.name}
            </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-line border-t border-line text-center">
            <div className="p-3">
              <div className="label">Independent SoH</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{soh ? `${soh.data?.soh_percent}%` : "—"}</div>
              {soh && <div className="text-[0.65rem] text-muted">{soh.organisation.name}</div>}
            </div>
            <div className="p-3">
              <div className="label">Events</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{p.lifecycle_events.length}</div>
              <div className="text-[0.65rem] text-muted">{third} independent</div>
            </div>
            <div className="p-3">
              <div className="label">Sources</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{orgs}</div>
              <div className="text-[0.65rem] text-muted">organisations</div>
            </div>
          </div>
        </Card>

        <VerifyPanel tarId={row.tarId} version={row.currentVersion} displayed={p} />
        <Link
          href={`/verify?id=${encodeURIComponent(row.tarId)}`}
          className="block rounded-xl border border-line-2 bg-card px-4 py-3 text-sm hover:border-ink"
        >
          <span className="font-semibold">Don&apos;t trust this website?</span>{" "}
          <span className="text-ink-2">Rebuild this passport straight from the Compellio Registry →</span>
        </Link>

        <Card>
          <CardHeader title="Buyer checklist" hint="What the anchored record tells you" />
          <Insights p={p} />
        </Card>

        {(p.lineage.previous_passport || p.lineage.successor_passport) && (
          <Card>
            <CardHeader title="Passport lineage" hint="This battery has more than one life" />
            <div className="p-4">
              <Lineage p={p} hrefFor={(pid) => `/p/${encodeURIComponent(pid)}`} />
            </div>
          </Card>
        )}

        <Card>
          <CardHeader title="Where it came from & what happened" hint="Who submitted each event, and the evidence behind it" />
          <div className="p-4 sm:p-5">
            <Timeline p={p} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Specifications" hint={`Current application: ${p.current_application}`} />
          <div className="p-4 sm:p-5">
            <Specs p={p} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Version history" hint="Earlier versions remain readable and verifiable" />
          <VersionHistory tarId={row.tarId} rows={versions} />
        </Card>

        <Card className="p-5 text-sm text-ink-2">
          <h2 className="font-semibold text-ink">How to read this passport</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            <li>
              Each event is <b>signed off by a named organisation</b>. <span className="text-ok">◆ Independent assessments</span> come from a third party with a
              report attached. <span className="text-warn">◇ Self-declared</span> events are claims by the submitter.
            </li>
            <li>
              Every change creates a new version registered with the <b>Compellio Registry</b>. Its SHA-256 fingerprint is held by a smart contract.
            </li>
            <li>Your browser recomputes the fingerprint and compares it with the blockchain. A match means nothing was altered after anchoring.</li>
            <li>Evidence files are not public on-chain, but you can check any copy you receive against the anchored fingerprint.</li>
          </ul>
          <div className="hash mt-3 text-muted">{row.tarId}</div>
        </Card>
      </main>
    </div>
  );
}
