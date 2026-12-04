import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { AtAGlance, Insights, Lineage, Nameplate, Specs, Timeline } from "@/components/passport-view";
import { RequestTestForm } from "@/components/request-test";
import { ShareButton } from "@/components/share-button";
import { Card, CardHeader, DemoBanner, Logo } from "@/components/ui";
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
  // Offer a test when there is no recent independent result for this battery in its current life.
  const canRequest = (TESTABLE as readonly string[]).includes(p.status) && needsFreshTest(reading) && labs.length > 0;
  const here = (pid: string) => `/p/${encodeURIComponent(pid)}?lang=${lang}`;

  return (
    <div lang={lang} className="min-h-screen pb-16">
      <DemoBanner lang={lang} />
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <Logo light />
          <nav className="flex rounded-md border border-white/25 p-0.5 text-xs font-semibold" aria-label="Language">
            {LANGS.map((l) => (
              <Link
                key={l}
                href={`?lang=${l}`}
                aria-current={l === lang ? "page" : undefined}
                className={`rounded-[4px] px-2.5 py-1 uppercase ${l === lang ? "bg-white text-ink" : "text-white/70 hover:text-white"}`}
              >
                {l}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-5">
        <Nameplate p={p} lang={lang} />
        <div className="no-print grid grid-cols-2 gap-2">
          <ShareButton
            url={`${base}/p/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
            title={L("Battery passport {id}: health, history and on-chain proof", { id: p.passport_id })}
            label={L("Share with a buyer")}
            copiedLabel={L("Link copied")}
            className="rounded-lg border border-line-2 bg-card px-3 py-2.5 text-sm font-semibold hover:border-ink"
          />
          <Link
            href={`/certificate/${encodeURIComponent(p.passport_id)}?lang=${lang}`}
            className="rounded-lg bg-ink px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-ink-2"
          >
            {L("Health certificate")}
          </Link>
        </div>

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
          <span className="text-ink-2">{L("Rebuild this passport straight from the Compellio Registry.")}</span>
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
