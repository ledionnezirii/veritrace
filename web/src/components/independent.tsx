"use client";

// Independent verifier: rebuilds a passport purely from the Compellio Registry and the
// chain. Nothing here reads the VERITRACE database, so it keeps working even if our
// app were offline or its data were altered.
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  EVENTS,
  STATUS_LABELS,
  chronological,
  type BatteryStatus,
  type Passport,
} from "@/lib/passport";
import {
  EuCompliance,
  HealthRing,
  Insights,
  Lineage,
  Specs,
  StorySteps,
  Timeline,
} from "./passport-view";
import { Card, CardHeader, StatusBadge } from "./ui";
import { VerifyPanel, VersionHistory } from "./verify";

type Tar = { id: string; version: number; checksum: string; data: unknown };
type Loaded = {
  tar: Tar;
  passport: Passport;
  profileTitle: string | null;
  rows: Parameters<typeof VersionHistory>[0]["rows"];
};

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
  const { matches } = await getJson<{
    matches: { id: string; version: number }[];
  }>(`/api/registry/find?q=${encodeURIComponent(decodeURIComponent(id))}`);
  return matches[0].id;
}

async function load(input: string): Promise<Loaded> {
  const tarId = await resolve(input);
  const tar = await getJson<Tar>(`/api/registry/${tarId}`);
  const passport = tar.data as Passport;
  if (passport?.["@type"] !== "EVBatteryPassport")
    throw new Error("This TAR is not a VERITRACE battery passport.");

  const [profile, versions] = await Promise.all([
    getJson<Tar>(`/api/registry/${passport["@context"]}`).catch(() => null),
    Promise.all(
      Array.from({ length: tar.version }, (_, i) =>
        getJson<Tar>(`/api/registry/version/${tarId}:${i + 1}`),
      ),
    ),
  ]);

  // Version history derived from the records themselves: each version's newest event.
  const rows = versions
    .map((v) => {
      const p = v.data as Passport;
      const last = [...p.lifecycle_events]
        .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at))
        .at(-1)!;
      return {
        version: v.version,
        summary:
          v.version === 1
            ? "Passport registered"
            : (EVENTS[last.event_type]?.label ?? last.event_type),
        orgName: last.organisation.name,
        createdAt: last.recorded_at,
        checksum: v.checksum,
      };
    })
    .reverse();

  const title = (profile?.data as Record<string, unknown> | undefined)?.[
    "schema:title"
  ];
  return {
    tar,
    passport,
    profileTitle: typeof title === "string" ? title : null,
    rows,
  };
}

const STEPS = [
  [
    "Read the record",
    "The passport is fetched from the Compellio Registry, not from our database.",
  ],
  [
    "Recompute its fingerprint",
    "Your browser hashes the record (SHA-256 of its canonical JSON).",
  ],
  [
    "Compare with the chain",
    "The fingerprint must equal the checksum held by the record's smart contract.",
  ],
] as const;

export function IndependentVerifier({
  initial,
  examples = [],
}: {
  initial: string;
  examples?: { id: string; status: BatteryStatus }[];
}) {
  const router = useRouter();
  const [input, setInput] = useState(initial);
  const [state, setState] = useState<{
    loading: boolean;
    data?: Loaded;
    previous?: Passport | null;
    error?: string;
  }>({ loading: !!initial });

  const start = useCallback(
    (value: string) =>
      load(value)
        .then(async (data) => {
          // A second-life passport's health may come from its first life: read that record from the Registry too.
          const prev = data.passport.lineage.previous_passport;
          const previous = prev
            ? await load(prev.tar_id).then(
                (d) => d.passport,
                () => null,
              )
            : null;
          setState({ loading: false, data, previous });
        })
        .catch((e: Error) => setState({ loading: false, error: e.message })),
    [],
  );

  useEffect(() => {
    if (initial) start(initial);
  }, [initial, start]);

  const go = (value: string) => {
    if (!value.trim()) return;
    setState({ loading: true });
    router.replace(`/verify?id=${encodeURIComponent(value.trim())}`);
  };
  const p = state.data?.passport;

  return (
    <div className="space-y-6">
      <section className="shadow-card rounded-2xl border border-line bg-card p-5 sm:p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(input);
          }}
          className="flex flex-col gap-2.5 sm:flex-row"
        >
          <div className="relative flex-1">
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
            >
              <path d="M12 2.8l7.5 3v5.6c0 4.6-3.1 8.4-7.5 9.8-4.4-1.4-7.5-5.2-7.5-9.8V5.8z" />
              <path d="M8.6 12l2.4 2.4 4.4-4.6" />
            </svg>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Passport ID or TAR ID"
              aria-label="Passport ID or TAR ID"
              className="input !py-3 !pl-11 font-mono text-sm"
            />
          </div>
          <button className="btn btn-primary !px-6 !py-3">Verify</button>
        </form>
        {examples.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted">Try a demo passport:</span>
            {examples.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => {
                  setInput(e.id);
                  go(e.id);
                }}
                title={STATUS_LABELS[e.status]}
                className={`rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors ${
                  e.id === initial
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-line-2 bg-white text-ink-2 hover:border-brand hover:text-brand"
                }`}
              >
                {e.id}
              </button>
            ))}
          </div>
        )}
      </section>

      {!initial && (
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li
              key={title}
              className="shadow-card rounded-2xl border border-line bg-card p-5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-sm font-bold text-brand">
                {i + 1}
              </span>
              <div className="mt-3 font-semibold">{title}</div>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      )}

      {state.loading && (
        <div className="shadow-card flex items-center gap-3 rounded-2xl border border-line bg-card p-5 text-sm text-ink-2">
          <span
            className="h-5 w-5 animate-spin rounded-full border-2 border-brand-soft border-t-brand"
            aria-hidden
          />
          Reading the Registry and the blockchain…
        </div>
      )}
      {state.error && (
        <p className="rounded-2xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm text-bad">
          {state.error}
        </p>
      )}

      {state.data && p && (
        <>
          <section className="shadow-card rounded-2xl border border-line bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-muted">
                Read directly from the Compellio Registry
              </span>
              <StatusBadge status={p.status} />
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight">
              {p.battery.nominal_capacity_kwh} kWh {p.battery.chemistry} battery
            </h2>
            <p className="mt-1 text-sm text-ink-2">
              {p.battery.model}, made by {p.battery.manufacturer.name}. Operated
              by {p.current_operator.name}.
            </p>
            <div className="mt-2 inline-block rounded-lg bg-paper px-2.5 py-1 font-mono text-xs font-semibold text-ink-2">
              {p.passport_id}
            </div>
            <div className="mt-5 grid gap-5 border-t border-line pt-5 md:grid-cols-2 md:items-center">
              <HealthRing p={p} previous={state.previous} />
              <dl className="grid gap-2 text-xs">
                <div>
                  <dt className="label">TAR record</dt>
                  <dd className="hash">{state.data.tar.id}</dd>
                </div>
                <div>
                  <dt className="label">Record type</dt>
                  <dd>
                    {state.data.profileTitle ?? "Unknown profile"}{" "}
                    <span className="hash text-muted">({p["@context"]})</span>
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <VerifyPanel
            tarId={state.data.tar.id}
            version={state.data.tar.version}
            displayed={p}
          />

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader
                title="Its story in short"
                hint="From the anchored records"
              />
              <div className="px-5 pb-5 pt-4">
                <StorySteps p={p} previous={state.previous} />
              </div>
            </Card>
            <Card>
              <CardHeader
                title="Buyer checklist"
                hint="Derived only from the anchored record"
              />
              <div className="pt-2">
                <Insights p={p} />
              </div>
            </Card>
          </div>

          {(p.lineage.previous_passport || p.lineage.successor_passport) && (
            <Card>
              <CardHeader
                title="Passport lineage"
                hint="Follow the links: each one is verified the same way"
              />
              <div className="p-5 pt-4">
                <Lineage
                  p={p}
                  hrefFor={(pid) => `/verify?id=${encodeURIComponent(pid)}`}
                />
              </div>
            </Card>
          )}
          <Card>
            <CardHeader
              title="Lifecycle history"
              hint={`${chronological(p.lifecycle_events).length} ${chronological(p.lifecycle_events).length === 1 ? "event" : "events"}, as anchored`}
            />
            <div className="p-5">
              <Timeline p={p} />
            </div>
          </Card>
          <Card>
            <CardHeader title="Specifications" />
            <div className="p-5">
              <Specs p={p} />
            </div>
          </Card>
          <Card>
            <CardHeader
              title="EU Battery Regulation"
              hint="Passport data required by Regulation (EU) 2023/1542, Article 77 and Annex XIII"
            />
            <EuCompliance p={p} previous={state.previous} />
          </Card>
          <Card>
            <CardHeader
              title="Every version, from the Registry"
              hint="Verify any earlier version against the chain"
            />
            <VersionHistory tarId={state.data.tar.id} rows={state.data.rows} />
          </Card>
        </>
      )}
    </div>
  );
}
