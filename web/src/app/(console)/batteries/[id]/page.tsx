import Link from "next/link";
import { notFound } from "next/navigation";
import { DemoTools, EventForm, SecondLifeForm } from "@/components/forms";
import { DEMO_TOOLS } from "@/lib/service";
import { AtAGlance, Insights, Lineage, Nameplate, Specs, Timeline } from "@/components/passport-view";
import { CopyButton } from "@/components/share-button";
import { Card, CardHeader, Spec } from "@/components/ui";
import { VerifyPanel, VersionHistory } from "@/components/verify";
import { ROLE_LABELS, allowedEvents, canCreateSecondLife } from "@/lib/passport";
import { getBattery, getBatteryByPassport, getVersions, qrSvg, requestsVisibleTo } from "@/lib/queries";
import { RequestList } from "@/components/requests";
import { healthReading } from "@/lib/story";
import { currentOrg, listOrgs, publicBaseUrl } from "@/lib/server";

export default async function BatteryPage({ params }: PageProps<"/batteries/[id]">) {
  const { id } = await params;
  const row = await getBattery(id);
  if (!row) notFound();
  const p = row.payload;

  const [org, orgs, versions, base, previousRow] = await Promise.all([
    currentOrg(),
    listOrgs(),
    getVersions(row.id),
    publicBaseUrl(),
    p.lineage.previous_passport ? getBatteryByPassport(p.lineage.previous_passport.passport_id) : null,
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

  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-muted hover:text-ink">
        ← All passports
      </Link>

      <Nameplate
        p={p}
        aside={
          <a href={publicUrl} target="_blank" className="hidden shrink-0 text-center sm:block" title="Open the public passport">
            <div className="h-28 w-28 rounded-md border border-line p-1" dangerouslySetInnerHTML={{ __html: qr }} />
            <div className="mt-1 text-[0.7rem] font-medium text-ink-2">Scan for public passport</div>
          </a>
        }
      />
      <div className="-mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="text-ink-2">
          Latest independent SoH: <span className="font-semibold text-ink">{soh ? `${soh.data?.soh_percent}%` : "not assessed"}</span>
        </span>
        <span className="hash text-muted">{row.tarId}</span>
        <span className="ml-auto flex gap-4">
          <a href={publicUrl} target="_blank" className="font-medium text-brand underline-offset-2 hover:underline sm:hidden">
            Public passport
          </a>
          <Link href={`/label/${row.id}`} target="_blank" className="font-medium text-brand underline-offset-2 hover:underline">
            Print battery label
          </Link>
          <Link href={`/certificate/${encodeURIComponent(p.passport_id)}`} target="_blank" className="font-medium text-brand underline-offset-2 hover:underline">
            Health certificate
          </Link>
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="In short" hint="What a buyer reads first on the public passport" />
            <AtAGlance p={p} previous={previous} />
          </Card>

          <Card>
            <CardHeader title="All specifications" hint="Declared by the manufacturer at registration, including the EU passport fields" />
            <div className="p-5">
              <Specs p={p} />
            </div>
          </Card>

          {(p.lineage.previous_passport || p.lineage.successor_passport) && (
            <Card>
              <CardHeader title="Passport lineage" hint="Second-life passports reference the original TAR" />
              <div className="p-5">
                <Lineage p={p} hrefFor={(pid) => `/p/${encodeURIComponent(pid)}`} />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Lifecycle history" hint={`${p.lifecycle_events.length} events · each one anchored as a TAR version`} />
            <div className="p-5">
              <Timeline p={p} />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <VerifyPanel tarId={row.tarId} version={row.currentVersion} displayed={p} />
          <Card>
            <CardHeader title="Buyer checklist" hint="What a buyer sees on the public passport" />
            <Insights p={p} />
          </Card>

          {requests.length > 0 && (
            <Card className="border-warn/40">
              <CardHeader title="Open buyer test requests" hint="Visible to the chosen lab and the current operator only" />
              <RequestList rows={requests} org={org} showBattery={false} />
            </Card>
          )}

          {(types.length > 0 || secondLife) && (
            <Card>
              <CardHeader title="Submit lifecycle event" hint={`As ${org.name} (${ROLE_LABELS[org.role]})`} />
              <div className="space-y-6 p-5">
                {types.length > 0 && <EventForm batteryId={row.id} types={types} orgs={orgs} currentOperatorId={p.current_operator.id} />}
                {secondLife && (
                  <div className={types.length ? "border-t border-line pt-5" : ""}>
                    <h3 className="font-semibold">Second life</h3>
                    <p className="mb-4 mt-1 text-sm text-muted">
                      Registers a new passport for the repurposed battery that references this one, then closes this passport with a forward link.
                    </p>
                    <SecondLifeForm batteryId={row.id} />
                  </div>
                )}
              </div>
            </Card>
          )}
          {types.length === 0 && !secondLife && (
            <Card className="p-5 text-sm text-muted">
              {p.status === "repurposed" || p.status === "recycled"
                ? "This passport is closed. Its history remains readable and verifiable."
                : `${org.name} has no lifecycle events to submit at this stage. Switch organisation in the header.`}
            </Card>
          )}

          {DEMO_TOOLS && (
            <Card className="border-dashed">
              <CardHeader title="Demo tools" hint="For demonstrations only" />
              <div className="p-5">
                <DemoTools batteryId={row.id} />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title="Version history" hint="Every earlier version stays readable in the Registry" />
            <VersionHistory tarId={row.tarId} rows={versions} />
          </Card>

          <Card>
            <CardHeader title="Badge for sales listings" hint="Paste into a used-car or battery listing. It links buyers to this verifiable passport." />
            <div className="space-y-3 p-5">
              <a href={publicUrl} target="_blank" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element -- dynamic SVG badge */}
                <img src={`/badge/${encodeURIComponent(p.passport_id)}`} alt={`Listing badge for ${p.passport_id}`} className="max-w-full" />
              </a>
              <div className="flex items-start gap-2">
                <code className="hash min-w-0 flex-1 rounded-lg bg-paper p-2 text-[0.7rem] text-ink-2">{badgeHtml}</code>
                <CopyButton text={badgeHtml} className="shrink-0 rounded-lg border border-line-2 bg-white px-3 py-1.5 text-xs font-semibold hover:border-ink" />
              </div>
            </div>
          </Card>

          <Card className="space-y-3 p-5">
            <Spec label="Public passport URL" mono>
              <a href={publicUrl} target="_blank" className="underline">
                {publicUrl}
              </a>
            </Spec>
          </Card>
        </div>
      </div>
    </div>
  );
}
