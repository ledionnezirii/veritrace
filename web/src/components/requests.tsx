// Buyer test requests as the lab or the current operator sees them in the console.
import Link from "next/link";
import type { requestsVisibleTo } from "@/lib/queries";
import type { Org } from "@/lib/passport";

type Req = Awaited<ReturnType<typeof requestsVisibleTo>>[number];

export function RequestList({ rows, org, showBattery = true, batteryHref }: { rows: Req[]; org: Org; showBattery?: boolean; batteryHref?: (r: Req) => string }) {
  return (
    <ul className="divide-y divide-line">
      {rows.map((r) => {
        const forUs = r.labOrgId === org.id;
        return (
          <li key={r.id} className="space-y-1 px-5 py-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="rounded-full bg-warn-soft px-2 py-0.5 text-[0.7rem] font-semibold text-warn">{forUs ? "Test requested from you" : `Lab: ${r.labName}`}</span>
              {showBattery && batteryHref && (
                <Link href={batteryHref(r)} className="font-mono font-semibold text-brand hover:underline">
                  {r.passportId}
                </Link>
              )}
              <span className="text-xs text-muted">{r.createdAt.toISOString().slice(0, 10)}</span>
            </div>
            <div>
              <span className="font-medium">{r.requesterName}</span> · <span className="font-mono text-xs">{r.requesterContact}</span>
            </div>
            {r.note && <p className="text-ink-2">“{r.note}”</p>}
            <p className="text-xs text-muted">
              {forUs
                ? `Contact the buyer, test the battery with ${r.operatorName}, then record the independent health assessment with the report. The request closes automatically.`
                : `${r.labName} will contact you to arrange access to the battery.`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
