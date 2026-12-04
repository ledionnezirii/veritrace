// Battery health certificate: a one-page, printable view of the anchored passport for
// buyers and dealers. The QR code and the live seal tie the paper back to the blockchain.
import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { HealthGauge, StoryList } from "@/components/passport-view";
import { PrintButton } from "@/components/print-button";
import { Logo, StatusBadge } from "@/components/ui";
import { LiveSeal } from "@/components/verify";
import { CHAIN_NAMES, parseTarId } from "@/lib/chain";
import { LANGS, fmtDate, pickLang, t } from "@/lib/i18n";
import { getBatteryByPassport, getVersions, qrSvg } from "@/lib/queries";
import { publicBaseUrl } from "@/lib/server";

export async function generateMetadata({ params }: PageProps<"/certificate/[passportId]">): Promise<Metadata> {
  const { passportId } = await params;
  return { title: `Battery health certificate · ${decodeURIComponent(passportId)}` };
}

export default async function Certificate({ params, searchParams }: PageProps<"/certificate/[passportId]">) {
  const [{ passportId }, { lang: langParam }, h] = await Promise.all([params, searchParams, headers()]);
  const lang = pickLang(langParam, h.get("accept-language"));
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);

  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) notFound();
  const p = row.payload;
  const b = p.battery;
  const [versions, previousRow, base] = await Promise.all([
    getVersions(row.id),
    p.lineage.previous_passport ? getBatteryByPassport(p.lineage.previous_passport.passport_id) : null,
    publicBaseUrl(),
  ]);
  const previous = previousRow?.payload ?? null;
  const publicUrl = `${base}/p/${encodeURIComponent(p.passport_id)}?lang=${lang}`;
  const qr = await qrSvg(publicUrl);
  const latest = versions.find((v) => v.version === row.currentVersion);
  const { chainId, address } = parseTarId(row.tarId);
  // A second-life battery's history includes its first life, recorded in the previous passport.
  const events = [...(previous?.lifecycle_events ?? []), ...p.lifecycle_events];
  const both = previous ? ` (${L("both lives")})` : "";
  const facts: [string, React.ReactNode][] = [
    [L("Status"), <StatusBadge key="s" status={p.status} lang={lang} />],
    [L("Current operator"), p.current_operator.name],
    [L("Recorded events") + both, events.length],
    [L("Independent tests") + both, events.filter((e) => e.claim_type === "third_party_assessment").length],
    [L("Organisations involved") + both, new Set(events.map((e) => e.organisation.id)).size],
    [L("Handovers") + both, events.filter((e) => e.event_type === "ownership_transfer").length],
  ];

  return (
    <div lang={lang} className="min-h-screen bg-paper px-3 py-6 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 text-sm">
        <Link href={`/p/${encodeURIComponent(p.passport_id)}?lang=${lang}`} className="text-muted hover:text-ink">
          ← {L("Back to the passport")}
        </Link>
        <div className="flex items-center gap-2">
          <nav className="flex overflow-hidden rounded-full border border-line-2 text-xs font-semibold" aria-label="Language">
            {LANGS.map((l) => (
              <Link key={l} href={`?lang=${l}`} className={`px-2.5 py-1 uppercase ${l === lang ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
                {l}
              </Link>
            ))}
          </nav>
          <PrintButton label={L("Print / save as PDF")} />
        </div>
      </div>

      <article className="cert-frame mx-auto max-w-[210mm] rounded-xl bg-card p-2 shadow-[0_12px_40px_-20px_rgba(17,26,51,0.45)] print:rounded-none print:shadow-none">
        <header className="passport-band rounded-lg px-6 py-5 text-white print:py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Logo light />
            <span className="rounded-full border border-white/25 px-3 py-0.5 text-[0.65rem] uppercase tracking-widest text-white/75">
              {L("Digital battery passport")}
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">{L("Battery Health Certificate")}</h1>
          <p className="mt-1 text-sm text-white/70">{L("Issued from the anchored passport record. Scan the code to see the latest version.")}</p>
        </header>

        <div className="space-y-6 px-5 py-6 sm:px-7 print:space-y-4 print:py-4">
          <section className="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="label">{L("Passport ID")}</div>
              <div className="break-all font-mono text-2xl font-bold">{p.passport_id}</div>
              <div className="mt-1 text-ink-2">
                {b.model} · {b.chemistry} · {b.nominal_capacity_kwh} kWh · {b.nominal_voltage_v} V
              </div>
              <div className="text-sm text-muted">
                {L("Made by {m} in {c} in {d}.", { m: b.manufacturer.name, c: L(b.production_country), d: fmtDate(lang, b.production_date, { month: "long", year: "numeric" }) })}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-center gap-1 self-center sm:self-start">
              <div className="h-32 w-32 print:h-28 print:w-28 rounded-lg border border-line bg-white p-1.5" dangerouslySetInnerHTML={{ __html: qr }} />
              <div className="text-[0.65rem] font-semibold text-ink-2">{L("Scan to verify")}</div>
            </div>
          </section>

          <section className="grid gap-6 border-y border-line py-6 sm:grid-cols-[minmax(0,17rem)_1fr] print:py-4">
            <HealthGauge p={p} previous={previous} lang={lang} size="lg" />
            <div className="sm:border-l sm:border-line sm:pl-6">
              <div className="label">{L("Its story in short")}</div>
              <StoryList p={p} previous={previous} lang={lang} />
            </div>
          </section>

          <section className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
            {facts.map(([k, v]) => (
              <div key={k}>
                <div className="label">{k}</div>
                <div className="mt-0.5 font-medium">{v}</div>
              </div>
            ))}
          </section>

          <section className="grid gap-5 rounded-xl bg-paper p-5 sm:grid-cols-[auto_1fr] sm:items-center">
            <LiveSeal tarId={row.tarId} version={row.currentVersion} displayed={p} lang={lang} />
            <dl className="grid gap-1.5 text-xs sm:border-l sm:border-line-2 sm:pl-5">
              <div>
                <dt className="label">{L("Blockchain")}</dt>
                <dd>{L(CHAIN_NAMES[chainId] ?? `Chain ${chainId}`)}</dd>
              </div>
              <div>
                <dt className="label">{L("Record (Compellio TAR) · version")}</dt>
                <dd className="hash">
                  {address} · v{row.currentVersion}
                </dd>
              </div>
              {latest && (
                <div>
                  <dt className="label">{L("Fingerprint (SHA-256) held by the contract")}</dt>
                  <dd className="hash">{latest.checksum.toLowerCase()}</dd>
                </div>
              )}
            </dl>
          </section>

          <footer className="space-y-1.5 text-[0.7rem] leading-relaxed text-muted">
            <p>
              {L("Generated on {d} from passport version {v}. The passport behind the QR code is always the latest version and may contain newer events.", {
                d: fmtDate(lang, new Date().toISOString()),
                v: row.currentVersion,
              })}
            </p>
            <p>
              {L(
                "Integrity, not truth: a match proves the record has not been altered since it was anchored. Whether each claim is accurate depends on who submitted it and the evidence attached.",
              )}
            </p>
            <p className="font-semibold text-warn">{L("Demo environment: all batteries, organisations and measurements are fictional test data.")}</p>
          </footer>
        </div>
      </article>
    </div>
  );
}
