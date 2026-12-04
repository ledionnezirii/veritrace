import Link from "next/link";
import type { ReactNode } from "react";
import {
  BarList,
  Donut,
  EventsByYear,
  HealthMeter,
  type Slice,
  type YearBar,
} from "@/components/charts";
import { RequestList } from "@/components/requests";
import { Card, CardHeader, StatusBadge } from "@/components/ui";
import { CHAIN_NAMES, parseTarId } from "@/lib/chain";
import { STATUS_LABELS, type BatteryStatus } from "@/lib/passport";
import {
  listBatteries,
  recentActivity,
  requestsVisibleTo,
  versionCount,
} from "@/lib/queries";
import { currentOrg, getProfileTarId } from "@/lib/server";
import { healthReading } from "@/lib/story";

const BAND_COLORS = {
  ok: "var(--color-chart-ok)",
  warn: "var(--color-chart-warn)",
  info: "var(--color-chart-info)",
  bad: "var(--color-chart-bad)",
  none: "var(--color-chart-none)",
} as const;

function bandKey(soh?: number): keyof typeof BAND_COLORS {
  if (soh === undefined) return "none";
  return soh >= 80 ? "ok" : soh >= 70 ? "warn" : soh >= 50 ? "info" : "bad";
}

const tile = (d: ReactNode) => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {d}
  </svg>
);

function Kpi({
  label,
  value,
  note,
  icon,
  tone,
}: {
  label: string;
  value: number;
  note: string;
  icon: ReactNode;
  tone: string;
}) {
  return (
    <div className="shadow-card flex flex-col items-start gap-3 rounded-2xl border border-line bg-card p-4 sm:flex-row sm:gap-4 sm:p-5">
      <span
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl sm:h-12 sm:w-12 ${tone}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-sm text-muted">{label}</div>
        <div className="mt-0.5 text-[1.75rem] font-bold leading-tight">
          {value}
        </div>
        <div className="mt-0.5 text-xs text-muted">{note}</div>
      </div>
    </div>
  );
}

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status =
    typeof sp.status === "string" && sp.status in STATUS_LABELS
      ? (sp.status as BatteryStatus)
      : "";
  const mine = sp.mine === "1";
  const [allRows, activity, versions, org, profile] = await Promise.all([
    listBatteries(),
    recentActivity(6),
    versionCount(),
    currentOrg(),
    getProfileTarId(),
  ]);
  const requests = await requestsVisibleTo(org);
  const chain = profile ? CHAIN_NAMES[parseTarId(profile).chainId] : null;

  const byPassport = new Map(allRows.map((r) => [r.passportId, r.payload]));
  const sohOf = new Map(
    allRows.map((r) => {
      const prev = r.payload.lineage.previous_passport;
      const soh = healthReading(
        r.payload,
        prev ? byPassport.get(prev.passport_id) : null,
      )?.event.data?.soh_percent;
      return [r.id, soh === undefined ? undefined : Number(soh)];
    }),
  );
  const secondLife = allRows.filter(
    (r) => r.payload.lineage.previous_passport,
  ).length;
  const inUse = allRows.filter(
    (r) =>
      r.payload.status === "in_vehicle" || r.payload.status === "second_life",
  ).length;

  // Lifecycle events per year, split by who stands behind the claim.
  const years = new Map<number, YearBar>();
  for (const r of allRows)
    for (const e of r.payload.lifecycle_events) {
      const y = Number(e.occurred_at.slice(0, 4));
      const bar = years.get(y) ?? { year: y, self: 0, third: 0 };
      if (e.claim_type === "third_party_assessment") bar.third++;
      else bar.self++;
      years.set(y, bar);
    }
  const ys = [...years.keys()];
  const yearBars: YearBar[] = ys.length
    ? Array.from(
        { length: Math.max(...ys) - Math.min(...ys) + 1 },
        (_, i) =>
          years.get(Math.min(...ys) + i) ?? {
            year: Math.min(...ys) + i,
            self: 0,
            third: 0,
          },
      )
    : [];
  const totalEvents = yearBars.reduce((n, b) => n + b.self + b.third, 0);
  const totalTests = yearBars.reduce((n, b) => n + b.third, 0);

  const bands = { ok: 0, warn: 0, info: 0, bad: 0, none: 0 };
  for (const r of allRows) bands[bandKey(sohOf.get(r.id))]++;
  const slices: Slice[] = [
    {
      label: "Good for an EV (80% and above)",
      count: bands.ok,
      color: BAND_COLORS.ok,
    },
    { label: "Ageing (70–79%)", count: bands.warn, color: BAND_COLORS.warn },
    {
      label: "Second-life range (50–69%)",
      count: bands.info,
      color: BAND_COLORS.info,
    },
    {
      label: "Recycling range (below 50%)",
      count: bands.bad,
      color: BAND_COLORS.bad,
    },
    { label: "Not tested yet", count: bands.none, color: BAND_COLORS.none },
  ];

  const statusRows = (Object.keys(STATUS_LABELS) as BatteryStatus[])
    .map((s) => ({
      label: STATUS_LABELS[s],
      count: allRows.filter((r) => r.payload.status === s).length,
    }))
    .filter((r) => r.count > 0);

  const needle = q.toLowerCase();
  const rows = allRows.filter((r) => {
    const p = r.payload;
    if (status && p.status !== status) return false;
    if (mine && p.current_operator.id !== org.id) return false;
    if (!needle) return true;
    return [
      r.passportId,
      r.tarId,
      p.battery.chemistry,
      p.battery.model,
      p.current_operator.name,
      p.current_application,
      p.battery.manufacturer.name,
    ].some((v) => v.toLowerCase().includes(needle));
  });
  const filtered = Boolean(q || status || mine);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Battery passports
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Every lifecycle event has a known source and evidence, and each
            version is anchored through the Compellio Registry.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/verify" className="btn btn-secondary">
            Verify a passport
          </Link>
          {org.role === "manufacturer" && (
            <Link href="/batteries/new" className="btn btn-primary">
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                aria-hidden
              >
                <path d="M12 5v14M5 12h14" />
              </svg>
              Register battery
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi
          label="Passports"
          value={allRows.length}
          note={`${inUse} in use today`}
          tone="bg-brand-soft text-brand"
          icon={tile(
            <>
              <rect x="2.5" y="6.5" width="16" height="11" rx="2.2" />
              <path d="M21.5 10.5v3M6.5 10v4M10 10v4M13.5 10v4" />
            </>,
          )}
        />
        <Kpi
          label="Anchored versions"
          value={versions}
          note={chain ? `On ${chain}` : "Through the Compellio Registry"}
          tone="bg-[#f1edfe] text-[#6a4ee0]"
          icon={tile(
            <>
              <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
              <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
            </>,
          )}
        />
        <Kpi
          label="Second-life passports"
          value={secondLife}
          note="Reused instead of recycled"
          tone="bg-ok-soft text-ok"
          icon={tile(
            <>
              <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
              <path d="M20 4v4.5h-4.5" />
              <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
              <path d="M4 20v-4.5h4.5" />
            </>,
          )}
        />
        <Kpi
          label="Open test requests"
          value={requests.length}
          note="From buyers, for you to handle"
          tone="bg-warn-soft text-warn"
          icon={tile(
            <>
              <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3" />
              <path d="M7.5 14h9" />
            </>,
          )}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader
            title="Lifecycle events per year"
            hint={`${totalEvents} events in all passports, ${totalTests} of them independent tests`}
          />
          <div className="px-5 pb-5 pt-3">
            {yearBars.length ? (
              <EventsByYear data={yearBars} />
            ) : (
              <p className="py-10 text-center text-sm text-muted">
                No events recorded yet.
              </p>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader
            title="Battery health"
            hint="Latest independent measurement of each passport"
          />
          <div className="px-5 pb-5 pt-4">
            <Donut slices={slices} total={allRows.length} unit="passports" />
          </div>
        </Card>
      </div>

      {requests.length > 0 && (
        <Card id="requests" className="border-warn/30">
          <CardHeader
            title={`Buyer test requests (${requests.length})`}
            hint="Sent from public passports. Contact details stay off-chain."
          />
          <RequestList
            rows={requests}
            org={org}
            batteryHref={(r) => `/batteries/${r.batteryId}`}
          />
        </Card>
      )}
      <Card className="overflow-hidden">
        <CardHeader
          title="Registered batteries"
          hint={
            filtered
              ? `${rows.length} of ${allRows.length} shown${q ? ` for “${q}”` : ""}`
              : "Newest activity first"
          }
          right={
            <form className="flex flex-wrap items-center gap-2 text-sm">
              {q && <input type="hidden" name="q" value={q} />}
              <select
                name="status"
                defaultValue={status}
                className="input !w-auto !py-1.5"
                aria-label="Status"
              >
                <option value="">All statuses</option>
                {Object.entries(STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-1.5 rounded-[10px] border border-line-2 px-2.5 py-1.5 text-ink-2">
                <input
                  type="checkbox"
                  name="mine"
                  value="1"
                  defaultChecked={mine}
                  className="accent-brand"
                />
                Operated by us
              </label>
              <button className="btn btn-secondary btn-sm">Filter</button>
              {filtered && (
                <Link href="/" className="px-1 text-muted hover:text-ink">
                  Clear
                </Link>
              )}
            </form>
          }
        />
        {allRows.length > 0 && rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">
            No passports match these filters.
          </p>
        ) : rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-muted">
            No passports yet.{" "}
            {org.role === "manufacturer"
              ? "Register the first battery."
              : "Switch to Demo Cells GmbH to register one."}
          </p>
        ) : (
          <>
            <ul className="mt-3 divide-y divide-line border-t border-line md:hidden">
              {rows.map((r) => {
                const soh = sohOf.get(r.id);
                return (
                  <li key={r.id}>
                    <Link
                      href={`/batteries/${r.id}`}
                      className="block space-y-2 px-5 py-4 active:bg-paper"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-mono text-[0.8rem] font-semibold text-brand [overflow-wrap:anywhere]">
                          {r.passportId}
                        </span>
                        <StatusBadge status={r.payload.status} />
                      </div>
                      <div className="text-sm">
                        <span className="font-medium">
                          {r.payload.battery.nominal_capacity_kwh} kWh{" "}
                          {r.payload.battery.chemistry}
                        </span>
                        <span className="text-muted">
                          , {r.payload.current_operator.name}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <HealthMeter
                          soh={soh}
                          color={BAND_COLORS[bandKey(soh)]}
                        />
                        <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-semibold text-ink-2">
                          v{r.currentVersion}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead className="bg-paper/70 text-left text-xs text-muted">
                  <tr>
                    {[
                      "Passport",
                      "Battery",
                      "Status",
                      "Operator",
                      "Health",
                      "Version",
                    ].map((h) => (
                      <th
                        key={h}
                        className="whitespace-nowrap px-5 py-3 font-semibold"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => {
                    const soh = sohOf.get(r.id);
                    return (
                      <tr key={r.id} className="hover:bg-paper/60">
                        <td className="px-5 py-3.5">
                          <Link
                            href={`/batteries/${r.id}`}
                            className="whitespace-nowrap font-mono text-[0.8rem] font-semibold text-brand hover:underline"
                          >
                            {r.passportId}
                          </Link>
                          <div className="text-xs text-muted">
                            {r.payload.battery.model}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="whitespace-nowrap font-medium">
                            {r.payload.battery.nominal_capacity_kwh} kWh{" "}
                            {r.payload.battery.chemistry}
                          </div>
                          <div className="max-w-[16rem] text-xs text-muted">
                            {r.payload.current_application}
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={r.payload.status} />
                        </td>
                        <td className="px-5 py-3.5 text-ink-2">
                          {r.payload.current_operator.name}
                        </td>
                        <td className="px-5 py-3.5">
                          <HealthMeter
                            soh={soh}
                            color={BAND_COLORS[bandKey(soh)]}
                          />
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-semibold text-ink-2">
                            v{r.currentVersion}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <Card className="xl:order-2">
          <CardHeader title="Where the batteries are now" />
          <div className="px-5 pb-5 pt-4">
            {statusRows.length ? (
              <BarList rows={statusRows} />
            ) : (
              <p className="text-sm text-muted">No passports yet.</p>
            )}
          </div>
        </Card>
        <Card className="lg:row-span-2 xl:order-1 xl:col-span-2 xl:row-span-1">
          <CardHeader
            title="Recent anchoring"
            hint="New passport versions written to the Registry"
          />
          <ul className="px-5 pb-4 pt-2">
            {activity.length === 0 && (
              <li className="py-4 text-sm text-muted">Nothing anchored yet.</li>
            )}
            {activity.map((a, i) => (
              <li
                key={i}
                className="flex gap-3 border-b border-line py-3 text-sm last:border-0"
              >
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-[0.7rem] font-bold text-brand">
                  v{a.version}
                </span>
                <div className="min-w-0">
                  <Link
                    href={`/batteries/${a.batteryId}`}
                    className="font-medium hover:text-brand"
                  >
                    {a.summary}
                  </Link>
                  <div className="text-xs text-muted">
                    {a.orgName}, version {a.version} of{" "}
                    <span className="whitespace-nowrap font-mono">
                      {a.passportId}
                    </span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="px-5 py-4 text-sm xl:order-3 xl:col-span-3">
          <div className="font-semibold">TAR Profile</div>
          <p className="mt-1 text-muted">
            Every passport points to this profile in its <code>@context</code>.
          </p>
          <div className="hash mt-2 text-ink-2">
            {profile ?? "Registered with the first passport"}
          </div>
        </Card>
      </div>
    </div>
  );
}
