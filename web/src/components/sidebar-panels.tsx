// Sidebar panels: the signed-in organisation's work queue, and a live check that the
// Compellio Registry and the blockchain are reachable.
import Link from "next/link";
import { createPublicClient, http } from "viem";
import { CHAIN_NAMES, parseTarId } from "@/lib/chain";
import type { Org } from "@/lib/passport";
import {
  listBatteries,
  recentActivity,
  requestsVisibleTo,
} from "@/lib/queries";
import { CHAIN_RPC_URL, REGISTRY_URL } from "@/lib/registry";
import { getProfileTarId } from "@/lib/server";

type Item = { label: string; count: number; href: string; alert?: boolean };

export async function YourWork({ org }: { org: Org }) {
  const [rows, requests] = await Promise.all([
    listBatteries(),
    requestsVisibleTo(org),
  ]);
  const passports = rows.map((r) => r.payload);
  const held = passports.filter((p) => p.current_operator.id === org.id);
  const heldWith = (status: string) =>
    held.filter((p) => p.status === status).length;

  const items: Item[] = [];
  if (org.role === "manufacturer") {
    items.push({
      label: "Passports you issued",
      count: passports.filter((p) =>
        p.lifecycle_events.some(
          (e) =>
            e.event_type === "manufactured" && e.organisation.id === org.id,
        ),
      ).length,
      href: "/",
    });
  }
  items.push({
    label: "Batteries you hold",
    count: held.length,
    href: "/?mine=1",
  });
  if (org.role === "service")
    items.push({
      label: "In vehicles",
      count: heldWith("in_vehicle"),
      href: "/?mine=1&status=in_vehicle",
    });
  if (org.role === "second_life")
    items.push({
      label: "In second life",
      count: heldWith("second_life"),
      href: "/?mine=1&status=second_life",
    });
  if (org.role === "recycler") {
    items.push({
      label: "Ready to recycle",
      count: heldWith("end_of_life"),
      href: "/?mine=1&status=end_of_life",
      alert: heldWith("end_of_life") > 0,
    });
    items.push({
      label: "Recycled",
      count: heldWith("recycled"),
      href: "/?mine=1&status=recycled",
    });
  }
  if (org.role === "assessor") {
    const tests = passports
      .flatMap((p) => p.lifecycle_events)
      .filter(
        (e) =>
          e.organisation.id === org.id && e.event_type === "health_assessment",
      ).length;
    items.push({ label: "Tests you recorded", count: tests, href: "/" });
  }
  if (org.role === "assessor" || requests.length > 0) {
    items.push({
      label: "Open test requests",
      count: requests.length,
      href: "/#requests",
      alert: requests.length > 0,
    });
  }

  return (
    <ul className="grid gap-0.5 text-sm">
      {items.map((i) => (
        <li key={i.label}>
          <Link
            href={i.href}
            className="flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-ink-2 hover:bg-paper hover:text-ink"
          >
            <span className="flex items-center gap-2">
              {i.label}
              {i.alert && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-chart-warn"
                  aria-label="needs attention"
                />
              )}
            </span>
            <span className="min-w-6 rounded-md bg-paper px-1.5 py-0.5 text-center text-xs font-semibold tabular-nums text-ink">
              {i.count}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ago(date: Date): string {
  const s = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h} h ago`;
  return `${Math.round(h / 24)} days ago`;
}

const TIMEOUT = 2500;

/** Asked live on every page load; nothing here is cached or read from our database except the last anchoring time. */
export async function NetworkStatus() {
  const profile = await getProfileTarId();
  const chainName = profile
    ? CHAIN_NAMES[parseTarId(profile).chainId]
    : "Blockchain";
  const client = createPublicClient({
    transport: http(CHAIN_RPC_URL, { timeout: TIMEOUT, retryCount: 0 }),
  });

  const [registry, block, last] = await Promise.all([
    profile
      ? fetch(`${REGISTRY_URL}/${profile}`, {
          cache: "no-store",
          signal: AbortSignal.timeout(TIMEOUT),
        }).then(
          (r) => r.ok,
          () => false,
        )
      : Promise.resolve(false),
    client.getBlockNumber().then(
      (n) => n,
      () => null,
    ),
    recentActivity(1).then((r) => r[0]?.createdAt ?? null),
  ]);

  const rows = [
    {
      label: "Compellio Registry",
      ok: registry,
      value: registry ? "Connected" : "Not reachable",
    },
    {
      label: chainName,
      ok: block !== null,
      value:
        block !== null
          ? `Block ${block.toLocaleString("en-US")}`
          : "Not reachable",
    },
  ];
  return (
    <div
      className="rounded-xl border border-line bg-card p-4 text-xs"
      aria-label="Network status"
    >
      <ul className="grid gap-2">
        {rows.map((r) => (
          <li key={r.label} className="flex items-start gap-2">
            <span
              className={`mt-1 h-2 w-2 shrink-0 rounded-full ${r.ok ? "bg-chart-ok" : "bg-chart-bad"}`}
              aria-hidden
            />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{r.label}</span>
              <span className={r.ok ? "text-muted tabular-nums" : "text-bad"}>
                {r.value}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {last && (
        <div className="mt-3 border-t border-line pt-2.5 text-muted">
          Last anchored {ago(new Date(last))}
        </div>
      )}
    </div>
  );
}

export function NetworkStatusSkeleton() {
  return (
    <div
      className="grid gap-2 rounded-xl border border-line bg-card p-4"
      aria-hidden
    >
      <div className="skeleton h-3.5 w-3/4" />
      <div className="skeleton h-3 w-1/2" />
      <div className="skeleton mt-1 h-3.5 w-2/3" />
      <div className="skeleton h-3 w-1/2" />
    </div>
  );
}
