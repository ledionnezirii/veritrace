import Link from "next/link";
import { Card, CardHeader, StatusBadge } from "@/components/ui";
import { STATUS_LABELS, type BatteryStatus } from "@/lib/passport";
import { healthReading } from "@/lib/story";
import {
  listBatteries,
  recentActivity,
  requestsVisibleTo,
  versionCount,
} from "@/lib/queries";
import { RequestList } from "@/components/requests";
import { currentOrg, getProfileTarId, listOrgs } from "@/lib/server";

export default async function Dashboard({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const status =
    typeof sp.status === "string" && sp.status in STATUS_LABELS
      ? (sp.status as BatteryStatus)
      : "";
  const mine = sp.mine === "1";
  const [allRows, activity, versions, org, profile, orgs] = await Promise.all([
    listBatteries(),
    recentActivity(),
    versionCount(),
    currentOrg(),
    getProfileTarId(),
    listOrgs(),
  ]);
  const requests = await requestsVisibleTo(org);
  const secondLife = allRows.filter(
    (r) => r.payload.lineage.previous_passport,
  ).length;
  const byPassport = new Map(allRows.map((r) => [r.passportId, r.payload]));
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
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="wide text-[1.75rem] font-extrabold leading-tight tracking-tight">
            Battery passports
          </h1>
          <p className="mt-1 max-w-2xl text-ink-2">
            Every lifecycle event has a known source, supporting evidence and a
            version anchored through the Compellio Registry.
          </p>
        </div>
        {org.role === "manufacturer" && (
          <Link
            href="/batteries/new"
            className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-2"
          >
            Register battery
          </Link>
        )}
      </div>

      <div className="overflow-hidden rounded-[10px] border border-line bg-card">
        <dl className="plate-grid grid-cols-2 !border-t-0 sm:grid-cols-4">
          {[
            ["Passports", allRows.length],
            ["Anchored versions", versions],
            ["Second-life passports", secondLife],
            ["Organisations", orgs.length],
          ].map(([label, value]) => (
            <div key={label} className="!px-5 !py-4">
              <dt className="label">{label}</dt>
              <dd className="wide mt-1 text-[1.9rem] font-bold leading-none">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader
            title="Registered batteries"
            hint={
              filtered
                ? `${rows.length} of ${allRows.length} shown`
                : "Newest activity first"
            }
          />
          <form
            className="flex flex-wrap items-center gap-2 border-b border-line px-5 py-3 text-sm"
            role="search"
          >
            <input
              name="q"
              defaultValue={q}
              placeholder="Search passport ID, model, operator, TAR…"
              className="input min-w-0 flex-1 basis-56 !py-1.5"
            />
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
            <label className="flex items-center gap-1.5 text-ink-2">
              <input
                type="checkbox"
                name="mine"
                value="1"
                defaultChecked={mine}
              />{" "}
              Operated by {org.name}
            </label>
            <button className="rounded-lg bg-ink px-3 py-1.5 font-semibold text-white hover:bg-ink-2">
              Filter
            </button>
            {filtered && (
              <Link href="/" className="text-muted underline hover:text-ink">
                Clear
              </Link>
            )}
          </form>
          {allRows.length > 0 && rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-muted">
              No passports match these filters.
            </p>
          ) : rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-muted">
              No passports yet.{" "}
              {org.role === "manufacturer"
                ? "Register the first battery."
                : "Switch to Demo Cells GmbH to register one."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    {[
                      "Passport",
                      "Battery",
                      "Status",
                      "Operator",
                      "SoH",
                      "Ver.",
                    ].map((h) => (
                      <th key={h} className="label px-5 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => {
                    const prev = r.payload.lineage.previous_passport;
                    const soh = healthReading(
                      r.payload,
                      prev ? byPassport.get(prev.passport_id) : null,
                    )?.event.data?.soh_percent;
                    return (
                      <tr key={r.id} className="hover:bg-paper">
                        <td className="px-5 py-3">
                          <Link
                            href={`/batteries/${r.id}`}
                            className="font-mono font-semibold text-brand hover:underline"
                          >
                            {r.passportId}
                          </Link>
                        </td>
                        <td className="px-5 py-3">
                          {r.payload.battery.chemistry} ·{" "}
                          {r.payload.battery.nominal_capacity_kwh} kWh
                          <div className="text-xs text-muted">
                            {r.payload.current_application}
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={r.payload.status} />
                        </td>
                        <td className="px-5 py-3">
                          {r.payload.current_operator.name}
                        </td>
                        <td className="px-5 py-3 font-semibold">
                          {soh !== undefined ? `${soh}%` : "—"}
                        </td>
                        <td className="px-5 py-3 text-ink-2">
                          v{r.currentVersion}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          {requests.length > 0 && (
            <Card className="border-warn/40">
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
          <Card>
            <CardHeader title="Recent anchoring" />
            <ul className="divide-y divide-line">
              {activity.length === 0 && (
                <li className="px-5 py-6 text-sm text-muted">
                  Nothing anchored yet.
                </li>
              )}
              {activity.map((a, i) => (
                <li key={i} className="px-5 py-3 text-sm">
                  <Link
                    href={`/batteries/${a.batteryId}`}
                    className="font-medium hover:underline"
                  >
                    {a.summary}
                  </Link>
                  <div className="text-xs text-muted">
                    {a.orgName}, version {a.version} of{" "}
                    <span className="whitespace-nowrap font-mono">
                      {a.passportId}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="px-5 py-4 text-sm">
            <div className="label">TAR Profile</div>
            <p className="mt-1 text-ink-2">
              Every passport points to this profile in its <code>@context</code>
              .
            </p>
            <div className="hash mt-2">
              {profile ?? "Registered with the first passport"}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
