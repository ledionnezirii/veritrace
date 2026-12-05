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
  /** Other TARs in the Registry that carry the same passport ID. */
  others: string[];
};

const TAR_RE = /urn:tar:eip155\.\d+:0x[0-9a-fA-F]{40}/;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? `HTTP ${res.status}`);
  return body as T;
}

async function resolve(input: string): Promise<{ id: string; others: string[] }> {
  const tar = TAR_RE.exec(input)?.[0];
  if (tar) return { id: tar, others: [] };
  const id = input.trim().split("/").pop()!.split("?")[0];
  const { matches } = await getJson<{
    matches: { id: string; version: number }[];
  }>(`/api/registry/find?q=${encodeURIComponent(decodeURIComponent(id))}`);
  // First issued comes first; any others are shown to the reader, never hidden.
  return { id: matches[0].id, others: matches.slice(1).map((m) => m.id) };
}

async function load(
  input: string,
  onStep?: (n: number) => void,
): Promise<Loaded> {
  onStep?.(0);
  const { id: tarId, others } = await resolve(input);
  const tar = await getJson<Tar>(`/api/registry/${tarId}`);
  onStep?.(1);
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
    others,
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

/** Live progress while the record is read from the Registry, then a skeleton of the result. */
function LoadingSteps({ step, hasPrev }: { step: number; hasPrev: boolean }) {
  const items = [
    "Finding the passport in the Compellio Registry",
    "Reading every anchored version",
    ...(hasPrev ? ["Reading its first-life passport"] : []),
  ];
  return (
    <section
      className="shadow-card rounded-xl border border-line bg-card p-5 sm:p-6"
      aria-live="polite"
      aria-busy="true"
    >
      <div className="font-semibold">Verifying the passport</div>
      <p className="text-sm text-muted">
        Nothing here comes from the VERITRACE database.
      </p>
      <ol className="mt-4 space-y-3">
        {items.map((label, i) => (
          <li key={label} className="flex items-center gap-3 text-sm">
            {i < step ? (
              <span
                className="grid h-5 w-5 place-items-center rounded-full bg-ok text-white"
                aria-label="Done"
              >
                <svg
                  width="11"
                  height="11"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            ) : i === step ? (
              <span
                className="h-5 w-5 animate-spin rounded-full border-2 border-line-2 border-t-ink"
                aria-label="In progress"
              />
            ) : (
              <span
                className="h-5 w-5 rounded-full border-2 border-line-2"
                aria-label="Waiting"
              />
            )}
            <span
              className={
                i > step
                  ? "text-muted"
                  : i === step
                    ? "font-medium"
                    : "text-ink-2"
              }
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-6 grid gap-3 border-t border-line pt-5" aria-hidden>
        <div className="skeleton h-6 w-2/3 max-w-sm" />
        <div className="skeleton h-4 w-1/2 max-w-xs" />
        <div className="mt-2 grid gap-4 sm:grid-cols-[112px_1fr]">
          <div className="skeleton h-28 w-28 !rounded-full" />
          <div className="grid content-center gap-2">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-4 w-2/3" />
            <div className="skeleton h-4 w-1/2" />
          </div>
        </div>
      </div>
    </section>
  );
}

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
    step?: number;
    hasPrev?: boolean;
    data?: Loaded;
    previous?: Passport | null;
    error?: string;
  }>({ loading: !!initial, step: 0 });

  const start = useCallback(
    (value: string) =>
      load(value, (step) => setState((s) => ({ ...s, step })))
        .then(async (data) => {
          // A second-life passport's health may come from its first life: read that record from the Registry too.
          const prev = data.passport.lineage.previous_passport;
          if (prev) setState((s) => ({ ...s, step: 2, hasPrev: true }));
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
    setState({ loading: true, step: 0 });
    router.replace(`/verify?id=${encodeURIComponent(value.trim())}`);
  };
  const p = state.data?.passport;

  return (
    <div className="space-y-6">
      <section className="shadow-card rounded-xl border border-line bg-card p-5 sm:p-6">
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
          <button
            className="btn btn-primary !px-6 !py-3 disabled:opacity-80"
            disabled={state.loading}
          >
            {state.loading ? (
              <>
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
                  aria-hidden
                />
                Verifying…
              </>
            ) : (
              "Verify"
            )}
          </button>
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
              className="shadow-card rounded-xl border border-line bg-card p-5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-soft text-sm font-bold text-brand">
                {i + 1}
              </span>
              <div className="mt-3 font-semibold">{title}</div>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ol>
      )}

      {state.loading && (
        <LoadingSteps step={state.step ?? 0} hasPrev={!!state.hasPrev} />
      )}
      {state.error && (
        <p className="rounded-xl border border-bad/30 bg-bad-soft px-5 py-4 text-sm text-bad">
          {state.error}
        </p>
      )}

      {state.data && p && (
        <div className="reveal space-y-6">
          {state.data.others.length > 0 && (
            <div className="rounded-xl border border-warn/30 bg-warn-soft px-5 py-4 text-sm text-ink-2">
              <p className="font-semibold text-warn">
                {state.data.others.length + 1} records in the Registry use
                the passport ID {p.passport_id}
              </p>
              <p className="mt-1">
                This shows the first one issued. A later record with the same
                ID may be a copy. Before you buy, check that the record below
                belongs to the battery in front of you. The others:
              </p>
              <ul className="mt-2 space-y-1">
                {state.data.others.map((id) => (
                  <li key={id}>
                    <a
                      href={`/verify?id=${encodeURIComponent(id)}`}
                      className="hash text-ink underline-offset-2 hover:underline"
                    >
                      {id}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <section className="shadow-card rounded-xl border border-line bg-card p-5 sm:p-6">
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

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0 space-y-6">
              <Card>
                <CardHeader
                  title="Its story in short"
                  hint="From the anchored records"
                />
                <div className="px-5 pb-5 pt-4">
                  <StorySteps p={p} previous={state.previous} />
                </div>
              </Card>

              {(p.lineage.previous_passport ||
                p.lineage.successor_passport) && (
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
            </div>
            <aside className="min-w-0 space-y-6">
              <VerifyPanel
                tarId={state.data.tar.id}
                version={state.data.tar.version}
                displayed={p}
              />
              <Card>
                <CardHeader
                  title="Buyer checklist"
                  hint="Derived only from the anchored record"
                />
                <div className="pt-2">
                  <Insights p={p} />
                </div>
              </Card>
              <Card>
                <CardHeader
                  title="Every version, from the Registry"
                  hint="Verify any earlier version against the chain"
                />
                <VersionHistory
                  tarId={state.data.tar.id}
                  rows={state.data.rows}
                />
              </Card>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
}
