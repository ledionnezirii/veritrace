import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import {
  EuCompliance,
  euSummary,
  HealthRing,
  Insights,
  KeySpecs,
  Lineage,
  Specs,
  StorySteps,
  Timeline,
} from "@/components/passport-view";
import { RequestTestForm } from "@/components/request-test";
import { ShareButton } from "@/components/share-button";
import {
  Card,
  CardHeader,
  DemoBanner,
  Logo,
  StatusBadge,
} from "@/components/ui";
import { VerifyPanel, VersionHistory } from "@/components/verify";
import { LANGS, fmtDate, pickLang, t } from "@/lib/i18n";
import { publicBaseUrl } from "@/lib/server";
import { healthReading, needsFreshTest } from "@/lib/story";
import {
  getBatteryByPassport,
  getVersions,
  listLabs,
  openRequestsPublic,
} from "@/lib/queries";
import { TESTABLE } from "@/lib/service";

export async function generateMetadata({
  params,
}: PageProps<"/p/[passportId]">): Promise<Metadata> {
  const { passportId } = await params;
  return { title: `${decodeURIComponent(passportId)} · VERITRACE EV passport` };
}

export default async function PublicPassport({
  params,
  searchParams,
}: PageProps<"/p/[passportId]">) {
  const [{ passportId }, { lang: langParam }, h] = await Promise.all([
    params,
    searchParams,
    headers(),
  ]);
  const lang = pickLang(langParam, h.get("accept-language"));
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);

  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) notFound();
  const p = row.payload;
  const [versions, previousRow, base, labs, pending] = await Promise.all([
    getVersions(row.id),
    p.lineage.previous_passport
      ? getBatteryByPassport(p.lineage.previous_passport.passport_id)
      : null,
    publicBaseUrl(),
    listLabs(),
    openRequestsPublic(row.id),
  ]);
  const previous = previousRow?.payload ?? null;
  const reading = healthReading(p, previous);
  // Offer a test when there is no recent independent result for this battery in its current life.
  const canRequest =
    (TESTABLE as readonly string[]).includes(p.status) &&
    needsFreshTest(reading) &&
    labs.length > 0;
  const here = (pid: string) => `/p/${encodeURIComponent(pid)}?lang=${lang}`;

  const fold = (title: string, hint: string, body: React.ReactNode) => (
    <details className="shadow-card group rounded-2xl border border-line bg-card [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4">
        <span>
          <span className="block font-bold">{title}</span>
          <span className="block text-sm text-muted">{hint}</span>
        </span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0 text-muted transition-transform group-open:rotate-180"
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <div className="border-t border-line">{body}</div>
    </details>
  );
  const b = p.battery;

  return (
    <div lang={lang} className="min-h-screen pb-16">
      <DemoBanner lang={lang} />
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <nav
            className="flex rounded-xl bg-paper p-1 text-xs font-semibold"
            aria-label="Language"
          >
            {LANGS.map((l) => (
              <Link
                key={l}
                href={`?lang=${l}`}
                aria-current={l === lang ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 uppercase ${l === lang ? "bg-card text-ink shadow-sm" : "text-muted hover:text-ink"}`}
              >
                {l}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        <section className="shadow-card rounded-3xl border border-line bg-card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-muted">
              {L("EV battery passport")}
            </span>
            <StatusBadge status={p.status} lang={lang} />
          </div>
          <h1 className="mt-2 text-[1.6rem] font-bold leading-tight tracking-tight sm:text-3xl">
            {L("{c} kWh {chem} battery", {
              c: b.nominal_capacity_kwh,
              chem: b.chemistry,
            })}
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            {b.model}.{" "}
            {L("Made by {m} in {c} in {d}.", {
              m: b.manufacturer.name,
              c: L(b.production_country),
              d: fmtDate(lang, b.production_date, {
                month: "long",
                year: "numeric",
              }),
            })}
          </p>
          <div className="mt-2 inline-block rounded-lg bg-paper px-2.5 py-1 font-mono text-xs font-semibold text-ink-2 [overflow-wrap:anywhere]">
            {p.passport_id}
          </div>

          <div className="mt-5 border-t border-line pt-5">
            <HealthRing
              p={p}
              previous={previous}
              lang={lang}
              requestHref={canRequest ? "#request-test" : undefined}
            />
          </div>

          <div className="no-print mt-5 grid grid-cols-2 gap-2.5">
            <ShareButton
              url={`${base}/p/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
              title={L(
                "Battery passport {id}: health, history and on-chain proof",
                { id: p.passport_id },
              )}
              label={L("Share with a buyer")}
              copiedLabel={L("Link copied")}
              className="btn btn-secondary w-full !whitespace-normal text-center"
            />
            <Link
              href={`/certificate/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
              className="btn btn-primary w-full !whitespace-normal text-center"
            >
              {L("Health certificate")}
            </Link>
          </div>
        </section>

        <VerifyPanel
          tarId={row.tarId}
          version={row.currentVersion}
          displayed={p}
          lang={lang}
        />

        <Card>
          <CardHeader
            title={L("Its story in short")}
            hint={L(
              "Written automatically from the anchored record. The full evidence is below.",
            )}
          />
          <div className="px-5 pb-5 pt-4">
            <StorySteps p={p} previous={previous} lang={lang} />
          </div>
        </Card>

        {(canRequest || pending.length > 0) && (
          <Card id="request-test" className="overflow-hidden">
            <CardHeader
              title={L("Want certainty before you buy?")}
              hint={L(
                "Ask an independent lab to test this battery. The result is added to this passport and anchored on-chain, so you can check it yourself.",
              )}
            />
            <div className="space-y-4 p-5">
              {pending.length > 0 && (
                <ul className="space-y-1.5">
                  {pending.map((r, i) => (
                    <li
                      key={i}
                      className="flex items-center gap-2 rounded-xl bg-warn-soft px-3 py-2.5 text-sm text-warn"
                    >
                      <span
                        className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-warn"
                        aria-hidden
                      />
                      {L(
                        "Test requested from {lab} on {d}, waiting for the result",
                        {
                          lab: r.labName,
                          d: fmtDate(lang, r.createdAt.toISOString()),
                        },
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {canRequest && (
                <RequestTestForm
                  passportId={p.passport_id}
                  labs={labs}
                  lang={lang}
                />
              )}
            </div>
          </Card>
        )}

        <Card>
          <CardHeader
            title={L("Specifications")}
            hint={L("Current application: {a}", {
              a: L(p.current_application),
            })}
          />
          <div className="px-5 pb-5 pt-4">
            <KeySpecs p={p} lang={lang} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title={L("Buyer checklist")}
            hint={L("What the anchored record tells you")}
          />
          <div className="pt-2">
            <Insights p={p} lang={lang} />
          </div>
        </Card>

        {fold(
          L("EU Battery Regulation"),

          L(
            "{have} of {total} required data points present",
            euSummary(p, previous),
          ),

          <EuCompliance p={p} previous={previous} lang={lang} />,
        )}

        {(p.lineage.previous_passport || p.lineage.successor_passport) && (
          <Card>
            <CardHeader
              title={L("Passport lineage")}
              hint={L("This battery has more than one life")}
            />
            <div className="p-5 pt-4">
              <Lineage p={p} hrefFor={here} lang={lang} />
            </div>
          </Card>
        )}

        <Card>
          <CardHeader
            title={L("Where it came from & what happened")}
            hint={L("Who submitted each event, and the evidence behind it")}
          />
          <div className="p-5 pt-5">
            <Timeline p={p} lang={lang} />
          </div>
        </Card>

        {fold(
          L("All specifications"),
          L("Including the EU battery passport fields"),
          <div className="p-5">
            <Specs p={p} lang={lang} />
          </div>,
        )}

        {fold(
          L("Version history"),
          L("Earlier versions remain readable and verifiable"),
          <VersionHistory tarId={row.tarId} rows={versions} lang={lang} />,
        )}

        {fold(
          L("How to read this passport"),
          L("What the checks mean, in four points"),
          <div className="p-5 text-sm text-ink-2">
            <ul className="list-disc space-y-1.5 pl-5">
              {[
                "Each event is signed off by a named organisation. Independent assessments come from a third party with a report attached; self-declared events are claims by the submitter.",
                "Every change creates a new version registered with the Compellio Registry. Its SHA-256 fingerprint is held by a smart contract.",
                "Your browser recomputes the fingerprint and compares it with the blockchain. A match means nothing was altered after anchoring.",
                "Evidence files are not public on-chain, but you can check any copy you receive against the anchored fingerprint.",
              ].map((s) => (
                <li key={s}>{L(s)}</li>
              ))}
            </ul>
          </div>,
        )}

        <Link
          href={`/verify?id=${encodeURIComponent(row.tarId)}`}
          className="shadow-card flex items-center gap-4 rounded-2xl border border-line bg-card px-5 py-4 text-sm hover:border-brand"
        >
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
            aria-hidden
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2.8l7.5 3v5.6c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V5.8z" />
              <path d="M8.6 12l2.4 2.4 4.4-4.6" />
            </svg>
          </span>
          <span>
            <span className="block font-semibold">
              {L("Don't trust this website?")}
            </span>
            <span className="text-ink-2">
              {L("Rebuild this passport straight from the Compellio Registry.")}
            </span>
          </span>
        </Link>

        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 pt-2 text-center">
          <span className="hash text-muted">{row.tarId}</span>
          <a
            href={`/api/passports/${encodeURIComponent(p.passport_id)}`}
            className="text-xs font-semibold text-brand hover:underline"
          >
            JSON
          </a>
        </div>
      </main>
    </div>
  );
}
