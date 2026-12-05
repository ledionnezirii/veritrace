import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoTools, EventForm, SecondLifeForm } from "@/components/forms";
import { DEMO_TOOLS } from "@/lib/service";
import {
  EuCompliance,
  HealthRing,
  Insights,
  Lineage,
  Specs,
  StorySteps,
  Timeline,
} from "@/components/passport-view";
import { CopyButton } from "@/components/share-button";
import { Card, CardHeader, StatusBadge } from "@/components/ui";
import { VerifyPanel, VersionHistory } from "@/components/verify";
import {
  ROLE_LABELS,
  allowedEvents,
  canCreateSecondLife,
} from "@/lib/passport";
import {
  getBattery,
  getBatteryByPassport,
  getVersions,
  qrSvg,
  requestsVisibleTo,
} from "@/lib/queries";
import { RequestList } from "@/components/requests";
import { healthReading } from "@/lib/story";
import { currentOrg, listOrgs, publicBaseUrl } from "@/lib/server";

export default async function BatteryPage({
  params,
}: PageProps<"/batteries/[id]">) {
  const { id } = await params;
  const row = await getBattery(id);
  if (!row) notFound();
  const p = row.payload;

  const [org, orgs, versions, base, previousRow] = await Promise.all([
    currentOrg(),
    listOrgs(),
    getVersions(row.id),
    publicBaseUrl(),
    p.lineage.previous_passport
      ? getBatteryByPassport(p.lineage.previous_passport.passport_id)
      : null,
  ]);
  const previous = previousRow?.payload ?? null;
  const requests = await requestsVisibleTo(org, row.id);
  const publicUrl = `${base}/p/${encodeURIComponent(p.passport_id)}`;
  const qr = await qrSvg(publicUrl);
  const types = allowedEvents(org, p);
  const secondLife = canCreateSecondLife(org, p);
  const soh = healthReading(p, previous)?.event;
  const badgeUrl = `${base}/badge/${encodeURIComponent(p.passport_id)}`;
  const badgeHtml = `<a href="${publicUrl}"><img src="${badgeUrl}" alt="VERITRACE EV battery passport ${p.passport_id}"></a>`;

  const events = p.lifecycle_events;
  const sohValue = soh?.data?.soh_percent;
  const linkIcon = (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
  const facts: [string, string, string][] = [
    [
      "Battery health",
      sohValue !== undefined ? `${sohValue}%` : "Not tested",
      sohValue !== undefined
        ? `Measured by ${soh!.organisation.name}`
        : "No independent test yet",
    ],
    [
      "Current operator",
      p.current_operator.name,
      ROLE_LABELS[p.current_operator.role],
    ],
    [
      "Anchored versions",
      String(row.currentVersion),
      row.currentVersion === 1 ? "Written on-chain" : "Each one written on-chain",
    ],
    [
      "Lifecycle events",
      String(events.length),
      (() => {
        const n = events.filter(
          (e) => e.claim_type === "third_party_assessment",
        ).length;
        return n === 0
          ? "No independent tests"
          : `${n} independent ${n === 1 ? "test" : "tests"}`;
      })(),
    ],
  ];

  return (
    <div className="space-y-6">
      <nav
        className="flex items-center gap-2 text-sm text-muted"
        aria-label="Breadcrumb"
      >
        <Link href="/" className="hover:text-ink">
          Dashboard
        </Link>
        <span aria-hidden>/</span>
        <span className="font-mono text-xs font-semibold text-ink-2">
          {p.passport_id}
        </span>
      </nav>

      <section className="shadow-card rounded-xl border border-line bg-card p-5 sm:p-6">
        <div className="flex gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={p.status} />
              <span className="text-sm text-muted">
                {p.current_application}
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-[1.75rem]">
              {p.battery.nominal_capacity_kwh} kWh {p.battery.chemistry} battery
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              {p.battery.model}, made by {p.battery.manufacturer.name} in{" "}
              {p.battery.production_country}.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-paper px-2.5 py-1 font-mono text-xs font-semibold text-ink-2">
                {p.passport_id}
              </span>
              <span className="hash text-muted">{row.tarId}</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <a
                href={publicUrl}
                target="_blank"
                className="btn btn-primary btn-sm"
              >
                {linkIcon}
                Public passport
              </a>
              <Link
                href={`/certificate/${encodeURIComponent(p.passport_id)}`}
                target="_blank"
                className="btn btn-secondary btn-sm"
              >
                Health certificate
              </Link>
              <Link
                href={`/label/${row.id}`}
                target="_blank"
                className="btn btn-secondary btn-sm"
              >
                Print battery label
              </Link>
            </div>
          </div>
          <a
            href={publicUrl}
            target="_blank"
            className="hidden shrink-0 text-center sm:block"
            title="Open the public passport"
          >
            <div
              className="h-32 w-32 rounded-lg border border-line bg-white p-1.5"
              dangerouslySetInnerHTML={{ __html: qr }}
            />
            <div className="mt-1.5 text-xs font-medium text-ink-2">
              Scan for public passport
            </div>
          </a>
        </div>
      </section>

      <dl className="shadow-card grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line xl:grid-cols-4">
        {facts.map(([k, v, note]) => (
          <div key={k} className="min-w-0 bg-card px-4 py-4 sm:px-5">
            <dt className="text-sm text-ink-2">{k}</dt>
            <dd className="mt-1 text-xl font-semibold leading-tight [overflow-wrap:anywhere]">
              {v}
            </dd>
            <dd className="mt-0.5 truncate text-xs text-muted">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader
              title="In short"
              hint="What a buyer reads first on the public passport"
            />
            <div className="grid gap-6 p-5 2xl:grid-cols-2">
              <HealthRing p={p} previous={previous} />
              <div className="border-t border-line pt-5 2xl:border-l 2xl:border-t-0 2xl:pl-6 2xl:pt-0">
                <StorySteps p={p} previous={previous} />
              </div>
            </div>
          </Card>

          {(p.lineage.previous_passport || p.lineage.successor_passport) && (
            <Card>
              <CardHeader
                title="Passport lineage"
                hint="Second-life passports reference the original TAR"
              />
              <div className="p-5 pt-4">
                <Lineage
                  p={p}
                  hrefFor={(pid) => `/p/${encodeURIComponent(pid)}`}
                />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader
              title="Lifecycle history"
              hint={
                events.length === 1
                  ? "1 event, anchored as a TAR version"
                  : `${events.length} events, each anchored as a TAR version`
              }
            />
            <div className="p-5">
              <Timeline p={p} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="All specifications"
              hint="Declared by the manufacturer at registration, including the EU passport fields"
            />
            <div className="p-5">
              <Specs p={p} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="EU Battery Regulation"
              hint="Passport data required by Regulation (EU) 2023/1542, Article 77 and Annex XIII"
            />
            <EuCompliance p={p} previous={previous} />
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          {requests.length > 0 && (
            <Card className="border-warn/40">
              <CardHeader
                title="Open buyer test requests"
                hint="Visible to the chosen lab and the current operator only"
              />
              <RequestList rows={requests} org={org} showBattery={false} />
            </Card>
          )}

          {(types.length > 0 || secondLife) && (
            <Card className="border-brand/30">
              <CardHeader
                title="Record a lifecycle event"
                hint={`As ${org.name} (${ROLE_LABELS[org.role]}). Each event becomes a new anchored version.`}
              />
              <div className="space-y-6 p-5">
                {types.length > 0 && (
                  <EventForm
                    batteryId={row.id}
                    types={types}
                    orgs={orgs}
                    currentOperatorId={p.current_operator.id}
                    minDate={p.battery.production_date}
                  />
                )}
                {secondLife && (
                  <div
                    className={types.length ? "border-t border-line pt-5" : ""}
                  >
                    <h3 className="font-semibold">Second life</h3>
                    <p className="mb-4 mt-1 text-sm text-muted">
                      Registers a new passport for the repurposed battery that
                      references this one, then closes this passport with a
                      forward link.
                    </p>
                    <SecondLifeForm batteryId={row.id} />
                  </div>
                )}
              </div>
            </Card>
          )}
          {types.length === 0 && !secondLife && (
            <Card className="flex gap-3 p-5 text-sm text-ink-2">
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-paper text-muted"
                aria-hidden
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="5" y="11" width="14" height="9" rx="2" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </svg>
              </span>
              <p>
                {p.status === "repurposed" || p.status === "recycled"
                  ? "This passport is closed. Its history remains readable and verifiable."
                  : `${org.name} has no lifecycle events to submit at this stage. Switch organisation in the top bar.`}
              </p>
            </Card>
          )}

          <VerifyPanel
            tarId={row.tarId}
            version={row.currentVersion}
            displayed={p}
          />

          <Card>
            <CardHeader
              title="Buyer checklist"
              hint="What a buyer sees on the public passport"
            />
            <div className="pt-2">
              <Insights p={p} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Version history"
              hint="Every earlier version stays readable in the Registry"
            />
            <div className="pt-2">
              <VersionHistory tarId={row.tarId} rows={versions} />
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Badge for sales listings"
              hint="Paste into a used-car or battery listing. It links buyers to this verifiable passport."
            />
            <div className="space-y-3 p-5">
              <a href={publicUrl} target="_blank" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element -- dynamic SVG badge */}
                <img
                  src={`/badge/${encodeURIComponent(p.passport_id)}`}
                  alt={`Listing badge for ${p.passport_id}`}
                  className="max-w-full"
                />
              </a>
              <div className="flex items-start gap-2">
                <code className="hash min-w-0 flex-1 rounded-lg bg-paper p-2.5 text-[0.7rem] text-ink-2">
                  {badgeHtml}
                </code>
                <CopyButton
                  text={badgeHtml}
                  className="btn btn-secondary btn-sm shrink-0"
                />
              </div>
              <div className="border-t border-line pt-3">
                <div className="label">Public passport URL</div>
                <a
                  href={publicUrl}
                  target="_blank"
                  className="hash text-brand hover:underline"
                >
                  {publicUrl}
                </a>
              </div>
            </div>
          </Card>

          {DEMO_TOOLS && (
            <Card className="border-dashed !shadow-none">
              <CardHeader title="Demo tools" hint="For demonstrations only" />
              <div className="p-5">
                <DemoTools batteryId={row.id} />
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
