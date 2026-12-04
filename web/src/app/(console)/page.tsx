import Link from "next/link";
import { Card, CardHeader, StatusBadge } from "@/components/ui";
import { latestAssessment } from "@/lib/passport";
import { listBatteries, recentActivity, versionCount } from "@/lib/queries";
import { currentOrg, getProfileTarId, listOrgs } from "@/lib/server";

export default async function Dashboard() {
  const [rows, activity, versions, org, profile, orgs] = await Promise.all([
    listBatteries(),
    recentActivity(),
    versionCount(),
    currentOrg(),
    getProfileTarId(),
    listOrgs(),
  ]);
  const secondLife = rows.filter((r) => r.payload.lineage.previous_passport).length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Battery passports</h1>
          <p className="mt-1 max-w-2xl text-ink-2">
            Every lifecycle event has a known source, supporting evidence and a version anchored through the Compellio Registry.
          </p>
        </div>
        {org.role === "manufacturer" && (
          <Link href="/batteries/new" className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand">
            + Register battery
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["Passports", rows.length],
          ["Anchored versions", versions],
          ["Second-life passports", secondLife],
          ["Organisations", orgs.length],
        ].map(([label, value]) => (
          <Card key={label} className="px-5 py-4">
            <div className="label">{label}</div>
            <div className="mt-1 font-mono text-3xl font-semibold">{value}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardHeader title="Registered batteries" hint="Newest activity first" />
          {rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-muted">
              No passports yet. {org.role === "manufacturer" ? "Register the first battery." : "Switch to Demo Cells GmbH to register one."}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    {["Passport", "Battery", "Status", "Operator", "SoH", "Ver."].map((h) => (
                      <th key={h} className="label px-5 py-2.5 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => {
                    const soh = latestAssessment(r.payload)?.data?.soh_percent;
                    return (
                      <tr key={r.id} className="hover:bg-paper">
                        <td className="px-5 py-3">
                          <Link href={`/batteries/${r.id}`} className="font-mono font-semibold text-brand hover:underline">
                            {r.passportId}
                          </Link>
                        </td>
                        <td className="px-5 py-3">
                          {r.payload.battery.chemistry} · {r.payload.battery.nominal_capacity_kwh} kWh
                          <div className="text-xs text-muted">{r.payload.current_application}</div>
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={r.payload.status} />
                        </td>
                        <td className="px-5 py-3">{r.payload.current_operator.name}</td>
                        <td className="px-5 py-3 font-mono">{soh !== undefined ? `${soh}%` : "—"}</td>
                        <td className="px-5 py-3 font-mono">v{r.currentVersion}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Recent anchoring" />
            <ul className="divide-y divide-line">
              {activity.length === 0 && <li className="px-5 py-6 text-sm text-muted">Nothing anchored yet.</li>}
              {activity.map((a, i) => (
                <li key={i} className="px-5 py-3 text-sm">
                  <Link href={`/batteries/${a.batteryId}`} className="font-medium hover:underline">
                    {a.summary}
                  </Link>
                  <div className="text-xs text-muted">
                    <span className="font-mono">{a.passportId}</span> · v{a.version} · {a.orgName}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="px-5 py-4 text-sm">
            <div className="label">TAR Profile</div>
            <p className="mt-1 text-ink-2">Every passport points to this profile in its <code>@context</code>.</p>
            <div className="hash mt-2">{profile ?? "Registered with the first passport"}</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
