"use client";

// Independent verifier: rebuilds a passport purely from the Compellio Registry and the
// chain. Nothing here reads the VERITRACE database, so it keeps working even if our
// app were offline or its data were altered.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { EVENTS, chronological, type Passport } from "@/lib/passport";
import { AtAGlance, Insights, Lineage, Specs, Timeline } from "./passport-view";
import { Card, CardHeader, StatusBadge } from "./ui";
import { VerifyPanel, VersionHistory } from "./verify";

type Tar = { id: string; version: number; checksum: string; data: unknown };
type Loaded = { tar: Tar; passport: Passport; profileTitle: string | null; rows: Parameters<typeof VersionHistory>[0]["rows"] };

const TAR_RE = /urn:tar:eip155\.\d+:0x[0-9a-fA-F]{40}/;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body as T;
}

async function resolve(input: string): Promise<string> {
  const tar = TAR_RE.exec(input)?.[0];
  if (tar) return tar;
  const id = input.trim().split("/").pop()!.split("?")[0];
  const { matches } = await getJson<{ matches: { id: string; version: number }[] }>(`/api/registry/find?q=${encodeURIComponent(decodeURIComponent(id))}`);
  return matches[0].id;
}

async function load(input: string): Promise<Loaded> {
  const tarId = await resolve(input);
  const tar = await getJson<Tar>(`/api/registry/${tarId}`);
  const passport = tar.data as Passport;
  if (passport?.["@type"] !== "EVBatteryPassport") throw new Error("This TAR is not a VERITRACE battery passport.");

  const [profile, versions] = await Promise.all([
    getJson<Tar>(`/api/registry/${passport["@context"]}`).catch(() => null),
    Promise.all(Array.from({ length: tar.version }, (_, i) => getJson<Tar>(`/api/registry/version/${tarId}:${i + 1}`))),
  ]);

  // Version history derived from the records themselves: each version's newest event.
  const rows = versions
    .map((v) => {
      const p = v.data as Passport;
      const last = [...p.lifecycle_events].sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)).at(-1)!;
      return {
        version: v.version,
        summary: v.version === 1 ? "Passport registered" : EVENTS[last.event_type]?.label ?? last.event_type,
        orgName: last.organisation.name,
        createdAt: last.recorded_at,
        checksum: v.checksum,
      };
    })
    .reverse();

  const title = (profile?.data as Record<string, unknown> | undefined)?.["schema:title"];
  return { tar, passport, profileTitle: typeof title === "string" ? title : null, rows };
}

export function IndependentVerifier({ initial }: { initial: string }) {
  const router = useRouter();
  const [input, setInput] = useState(initial);
  const [state, setState] = useState<{ loading: boolean; data?: Loaded; error?: string }>({ loading: !!initial });

  const start = useCallback(
    (value: string) =>
      load(value).then(
        (data) => setState({ loading: false, data }),
        (e: Error) => setState({ loading: false, error: e.message }),
      ),
    [],
  );

  useEffect(() => {
    if (initial) start(initial);
  }, [initial, start]);

  const p = state.data?.passport;

  return (
    <div className="space-y-5">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!input.trim()) return;
          setState({ loading: true });
          router.replace(`/verify?id=${encodeURIComponent(input.trim())}`);
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Passport ID (VT-2021-NMC-…) or TAR ID (urn:tar:eip155…)"
          className="input flex-1 font-mono"
        />
        <button className="rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand">Verify</button>
      </form>

      {state.loading && <p className="text-sm text-muted">Reading the Registry and the blockchain…</p>}
      {state.error && <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{state.error}</p>}

      {state.data && p && (
        <>
          <Card className="p-5">
            <div className="label">Read directly from the Compellio Registry</div>
            <h2 className="mt-1 break-all font-mono text-xl font-semibold">{p.passport_id}</h2>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
              <StatusBadge status={p.status} />
              {p.battery.chemistry} · {p.battery.nominal_capacity_kwh} kWh · operated by {p.current_operator.name}
            </div>
            <dl className="mt-3 grid gap-1 text-xs">
              <div>
                <dt className="label inline">TAR </dt>
                <dd className="hash inline">{state.data.tar.id}</dd>
              </div>
              <div>
                <dt className="label inline">Record type </dt>
                <dd className="inline">
                  {state.data.profileTitle ?? "Unknown profile"} <span className="hash text-muted">({p["@context"]})</span>
                </dd>
              </div>
            </dl>
          </Card>

          <VerifyPanel tarId={state.data.tar.id} version={state.data.tar.version} displayed={p} />
          <Card>
            <CardHeader title="In short" hint="Health and history in plain words, from this record only" />
            <AtAGlance p={p} />
          </Card>
          <Card>
            <CardHeader title="Buyer checklist" hint="Derived only from the anchored record" />
            <Insights p={p} />
          </Card>

          {(p.lineage.previous_passport || p.lineage.successor_passport) && (
            <Card>
              <CardHeader title="Passport lineage" hint="Follow the links: each one is verified the same way" />
              <div className="p-4">
                <Lineage p={p} hrefFor={(pid) => `/verify?id=${encodeURIComponent(pid)}`} />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader title="Lifecycle history" hint={`${chronological(p.lifecycle_events).length} events, as anchored`} />
            <div className="p-4 sm:p-5">
              <Timeline p={p} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Specifications" />
            <div className="p-4 sm:p-5">
              <Specs p={p} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Every version, from the Registry" hint="Verify any earlier version against the chain" />
            <VersionHistory tarId={state.data.tar.id} rows={state.data.rows} />
          </Card>
        </>
      )}
    </div>
  );
}
