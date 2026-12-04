import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AtAGlance, Insights, Lineage, Specs, Timeline } from "@/components/passport-view";
import { RequestTestForm } from "@/components/request-test";
import { ShareButton } from "@/components/share-button";
import { Card, CardHeader, DemoBanner, Logo, StatusBadge } from "@/components/ui";
import { VerifyPanel, VersionHistory } from "@/components/verify";
import { LANGS, fmtDate, pickLang, t } from "@/lib/i18n";
import { publicBaseUrl } from "@/lib/server";
import { healthReading, needsFreshTest } from "@/lib/story";
import { getBatteryByPassport, getVersions, listLabs, openRequestsPublic } from "@/lib/queries";
import { TESTABLE } from "@/lib/service";

export async function generateMetadata({ params }: PageProps<"/p/[passportId]">): Promise<Metadata> {
  const { passportId } = await params;
  return { title: `${decodeURIComponent(passportId)} · VERITRACE EV passport` };
}

export default async function PublicPassport({ params, searchParams }: PageProps<"/p/[passportId]">) {
  const [{ passportId }, { lang: langParam }, h] = await Promise.all([params, searchParams, headers()]);
  const lang = pickLang(langParam, h.get("accept-language"));
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);

  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) notFound();
  const p = row.payload;
  const [versions, previousRow, base, labs, pending] = await Promise.all([
    getVersions(row.id),
    p.lineage.previous_passport ? getBatteryByPassport(p.lineage.previous_passport.passport_id) : null,
    publicBaseUrl(),
    listLabs(),
    openRequestsPublic(row.id),
  ]);
  const previous = previousRow?.payload ?? null;
  const reading = healthReading(p, previous);
  const soh = reading?.event;
  // Offer a test when there is no recent independent result for this battery in its current life.
  const canRequest = (TESTABLE as readonly string[]).includes(p.status) && needsFreshTest(reading) && labs.length > 0;
  const third = p.lifecycle_events.filter((e) => e.claim_type === "third_party_assessment").length;
  const orgs = new Set(p.lifecycle_events.map((e) => e.organisation.id)).size;
  const here = (pid: string) => `/p/${encodeURIComponent(pid)}?lang=${lang}`;

  return (
    <div lang={lang} className="min-h-screen pb-16">
      <DemoBanner lang={lang} />
      <header className="passport-band px-5 pb-20 pt-4 text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <Logo light />
          <div className="flex items-center gap-2">
            <nav className="flex overflow-hidden rounded-full border border-white/25 text-[0.7rem] font-semibold" aria-label="Language">
              {LANGS.map((l) => (
                <Link key={l} href={`?lang=${l}`} className={`px-2.5 py-0.5 uppercase ${l === lang ? "bg-white text-ink" : "text-white/75 hover:text-white"}`}>
                  {l}
                </Link>
              ))}
            </nav>
            <span className="hidden rounded-full border border-white/25 px-2.5 py-0.5 text-[0.7rem] text-white/75 sm:inline">{L("Public passport")}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto -mt-16 max-w-2xl space-y-5 px-4">
        <Card className="overflow-hidden shadow-[0_12px_40px_-20px_rgba(17,26,51,0.45)]">
          <div className="p-5">
            <div className="label">{L("EV Battery Passport")}</div>
            <h1 className="mt-1 break-all font-mono text-xl font-semibold">{p.passport_id}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
              <StatusBadge status={p.status} lang={lang} />
              {p.battery.chemistry} · {p.battery.nominal_capacity_kwh} kWh · {p.battery.manufacturer.name}
            </div>
          <div className="no-print mt-4 flex flex-col gap-2 sm:flex-row">
            <ShareButton
              url={`${base}/p/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
              title={L("Battery passport {id}: health, history and on-chain proof", { id: p.passport_id })}
              label={`↗ ${L("Share with a buyer")}`}
              copiedLabel={L("Link copied")}
              className="w-full rounded-xl border border-line-2 bg-white px-4 py-2.5 text-sm font-semibold hover:border-ink sm:w-auto"
            />
            <Link
              href={`/certificate/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
              className="w-full rounded-xl bg-ink px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-brand sm:w-auto"
            >
              📄 {L("Health certificate")}
            </Link>
          </div>
          </div>
          <div className="grid grid-cols-3 divide-x divide-line border-t border-line text-center">
            <div className="p-3">
              <div className="label">{L("Independent SoH")}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{soh ? `${soh.data?.soh_percent}%` : "—"}</div>
              {soh && <div className="text-[0.65rem] text-muted">{soh.organisation.name}</div>}
            </div>
            <div className="p-3">
              <div className="label">{L("Events")}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{p.lifecycle_events.length}</div>
              <div className="text-[0.65rem] text-muted">{L("{n} independent", { n: third })}</div>
            </div>
            <div className="p-3">
              <div className="label">{L("Sources")}</div>
              <div className="mt-0.5 font-mono text-xl font-semibold">{orgs}</div>
              <div className="text-[0.65rem] text-muted">{L("organisations")}</div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title={L("In short")} hint={L("Health and history in plain words")} />
          <AtAGlance p={p} previous={previous} lang={lang} requestHref={canRequest ? "#request-test" : undefined} />
        </Card>

        {(canRequest || pending.length > 0) && (
          <Card id="request-test" className="overflow-hidden">
            <CardHeader
              title={L("Want certainty before you buy?")}
              hint={L("Ask an independent lab to test this battery. The result is added to this passport and anchored on-chain, so you can check it yourself.")}
            />
            <div className="space-y-4 p-5">
              {pending.length > 0 && (
                <ul className="space-y-1.5">
                  {pending.map((r, i) => (
                    <li key={i} className="flex items-center gap-2 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">
                      <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-warn" aria-hidden />
                      {L("Test requested from {lab} on {d}, waiting for the result", { lab: r.labName, d: fmtDate(lang, r.createdAt.toISOString()) })}
                    </li>
                  ))}
                </ul>
              )}
              {canRequest && <RequestTestForm passportId={p.passport_id} labs={labs} lang={lang} />}
            </div>
          </Card>
        )}

        <VerifyPanel tarId={row.tarId} version={row.currentVersion} displayed={p} lang={lang} />
        <Link
          href={`/verify?id=${encodeURIComponent(row.tarId)}`}
          className="block rounded-xl border border-line-2 bg-card px-4 py-3 text-sm hover:border-ink"
        >
          <span className="font-semibold">{L("Don't trust this website?")}</span>{" "}
          <span className="text-ink-2">{L("Rebuild this passport straight from the Compellio Registry →")}</span>
        </Link>

        <Card>
          <CardHeader title={L("Buyer checklist")} hint={L("What the anchored record tells you")} />
          <Insights p={p} lang={lang} />
        </Card>

        {(p.lineage.previous_passport || p.lineage.successor_passport) && (
          <Card>
            <CardHeader title={L("Passport lineage")} hint={L("This battery has more than one life")} />
            <div className="p-4">
              <Lineage p={p} hrefFor={here} lang={lang} />
            </div>
          </Card>
        )}

        <Card>
          <CardHeader title={L("Where it came from & what happened")} hint={L("Who submitted each event, and the evidence behind it")} />
          <div className="p-4 sm:p-5">
            <Timeline p={p} lang={lang} />
          </div>
        </Card>

        <Card>
          <CardHeader title={L("Specifications")} hint={L("Current application: {a}", { a: L(p.current_application) })} />
          <div className="p-4 sm:p-5">
            <Specs p={p} lang={lang} />
          </div>
        </Card>

        <Card>
          <CardHeader title={L("Version history")} hint={L("Earlier versions remain readable and verifiable")} />
          <VersionHistory tarId={row.tarId} rows={versions} lang={lang} />
        </Card>

        <Card className="p-5 text-sm text-ink-2">
          <h2 className="font-semibold text-ink">{L("How to read this passport")}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5">
            {[
              "Each event is signed off by a named organisation. Independent assessments come from a third party with a report attached; self-declared events are claims by the submitter.",
              "Every change creates a new version registered with the Compellio Registry. Its SHA-256 fingerprint is held by a smart contract.",
              "Your browser recomputes the fingerprint and compares it with the blockchain. A match means nothing was altered after anchoring.",
              "Evidence files are not public on-chain, but you can check any copy you receive against the anchored fingerprint.",
            ].map((s) => (
              <li key={s}>{L(s)}</li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="hash text-muted">{row.tarId}</span>
            <a href={`/api/passports/${encodeURIComponent(p.passport_id)}`} className="text-xs font-semibold text-brand underline">
              JSON
            </a>
          </div>
        </Card>
      </main>
    </div>
  );
}
