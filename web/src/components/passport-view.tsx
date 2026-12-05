// Components shared by the organisation console, the public passport and the independent verifier.
import Link from "next/link";
import {
  DATA_LABELS,
  EVENTS,
  ROLE_LABELS,
  STAGES,
  chronological,
  passportInsights,
  type Passport,
} from "@/lib/passport";
import { shortHash } from "@/lib/chain";
import { fmtDate, t, type Lang } from "@/lib/i18n";
import {
  HEALTH_BANDS,
  batteryStory,
  healthBand,
  healthReading,
} from "@/lib/story";
import { ClaimBadge, KeepIds, Spec, StatusBadge } from "./ui";
import type { ReactNode } from "react";
import { EvidenceCheck } from "./verify";

/**
 * The passport as a rating plate: identity and ratings in ruled cells, the way they are stamped
 * on the label of a real traction battery. Shared by the public passport, the console and the verifier.
 */
export function Nameplate({
  p,
  lang = "en",
  aside,
  title,
}: {
  p: Passport;
  lang?: Lang;
  aside?: ReactNode;
  title?: string;
}) {
  const L = (s: string) => t(lang, s);
  const b = p.battery;
  const cells: [string, ReactNode][] = [
    [L("Manufacturer"), b.manufacturer.name],
    [L("Model"), b.model],
    [L("Chemistry"), b.chemistry],
    [L("Nominal capacity"), `${b.nominal_capacity_kwh} kWh`],
    [L("Nominal voltage"), `${b.nominal_voltage_v} V`],
    [L("Mass"), `${b.mass_kg} kg`],
    [L("Production date"), fmtDate(lang, b.production_date)],
    [L("Current operator"), p.current_operator.name],
  ];
  return (
    <div className="plate">
      <div className="flex items-start gap-4 px-4 pb-4 pt-3.5 sm:px-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink-2">
              {title ?? L("EV battery passport")}
            </span>
            <StatusBadge status={p.status} lang={lang} />
          </div>
          <h1 className="wide mt-2 text-[1.45rem] font-extrabold leading-tight tracking-tight sm:text-[1.9rem]">
            {/* break only at the hyphens of the ID */}
            {p.passport_id.split("-").map((part, i) => (
              <span key={i}>
                {i > 0 && (
                  <>
                    -<wbr />
                  </>
                )}
                {part}
              </span>
            ))}
          </h1>
        </div>
        {aside}
      </div>
      <dl className="plate-grid grid-cols-2 sm:grid-cols-4">
        {cells.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[0.75rem] text-muted">{k}</dt>
            <dd className="mt-0.5 font-semibold leading-snug [overflow-wrap:anywhere]">
              {v}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function Specs({ p, lang = "en" }: { p: Passport; lang?: Lang }) {
  const b = p.battery;
  const L = (s: string) => t(lang, s);
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
      <Spec label={L("Manufacturer")}>{b.manufacturer.name}</Spec>
      <Spec label={L("Model")}>{b.model}</Spec>
      <Spec label={L("Chemistry")}>{b.chemistry}</Spec>
      <Spec label={L("Nominal capacity")}>{b.nominal_capacity_kwh} kWh</Spec>
      <Spec label={L("Nominal voltage")}>{b.nominal_voltage_v} V</Spec>
      <Spec label={L("Mass")}>{b.mass_kg} kg</Spec>
      <Spec label={L("Production date")}>
        {fmtDate(lang, b.production_date)}
      </Spec>
      <Spec label={L("Made in")}>{L(b.production_country)}</Spec>
      <Spec label={L("Category")}>{L(b.category)}</Spec>
      <Spec label={L("EU battery status")}>
        <span className="capitalize-first inline-block">
          {L(p.eu_battery_status ?? "original")}
        </span>
      </Spec>
      {b.voltage_min_v !== undefined && b.voltage_max_v !== undefined && (
        <Spec label={L("Voltage range")}>
          {b.voltage_min_v}–{b.voltage_max_v} V
        </Spec>
      )}
      {b.expected_lifetime_cycles !== undefined && (
        <Spec label={L("Expected lifetime")}>
          {b.expected_lifetime_cycles} {L("cycles")}
        </Spec>
      )}
      {b.carbon_footprint_kg_co2e_per_kwh !== undefined && (
        <Spec label={L("Carbon footprint")}>
          {b.carbon_footprint_kg_co2e_per_kwh} kg CO₂e/kWh
        </Spec>
      )}
      {b.recycled_content_percent && (
        <Spec label={L("Recycled content")}>
          {Object.entries(b.recycled_content_percent)
            .map(([m, v]) => `${L(m[0].toUpperCase() + m.slice(1))} ${v}%`)
            .join(" · ")}
        </Spec>
      )}
      {b.critical_raw_materials && (
        <div className="col-span-2 sm:col-span-3">
          <Spec label={L("Critical raw materials")}>
            {b.critical_raw_materials.join(", ")}
          </Spec>
        </div>
      )}
    </div>
  );
}

export function Lineage({
  p,
  hrefFor,
  lang = "en",
}: {
  p: Passport;
  hrefFor: (passportId: string) => string;
  lang?: Lang;
}) {
  const { previous_passport: prev, successor_passport: next } = p.lineage;
  if (!prev && !next) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      {prev && (
        <Link
          href={hrefFor(prev.passport_id)}
          className="flex-1 rounded-lg border border-line bg-white p-3 hover:border-brand"
        >
          <div className="label">
            {t(lang, "← Original passport (first life)")}
          </div>
          <div className="font-mono text-sm font-semibold">
            {prev.passport_id}
          </div>
          <div className="hash text-muted">
            {shortHash(prev.tar_id.split(":").pop()!, 8)}
          </div>
        </Link>
      )}
      <div className="flex-1 rounded-lg bg-brand p-3 text-white">
        <div className="label !text-white/75">{t(lang, "This passport")}</div>
        <div className="font-mono text-sm font-semibold">{p.passport_id}</div>
        <div className="text-xs text-white/80">
          {t(lang, p.current_application)}
        </div>
      </div>
      {next && (
        <Link
          href={hrefFor(next.passport_id)}
          className="flex-1 rounded-lg border border-line bg-white p-3 hover:border-brand"
        >
          <div className="label">
            {t(lang, "Successor passport (second life) →")}
          </div>
          <div className="font-mono text-sm font-semibold">
            {next.passport_id}
          </div>
          <div className="hash text-muted">
            {shortHash(next.tar_id.split(":").pop()!, 8)}
          </div>
        </Link>
      )}
    </div>
  );
}

export function Timeline({ p, lang = "en" }: { p: Passport; lang?: Lang }) {
  return (
    <ol className="relative">
      {chronological(p.lifecycle_events).map((e, i, all) => {
        const stage = STAGES.find((s) => s.n === e.stage);
        const last = i === all.length - 1;
        return (
          <li key={e.event_id} className="relative flex gap-4 pb-6">
            {!last && (
              <span
                className="absolute left-[15px] top-9 h-[calc(100%-2rem)] w-0.5 rounded-full bg-line"
                aria-hidden
              />
            )}
            <span
              className={`z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold ring-4 ring-white ${e.claim_type === "third_party_assessment" ? "bg-ok text-white" : "bg-ink text-white"}`}
            >
              {e.stage}
            </span>
            <div className="min-w-0 flex-1">
              <div className="label">
                {t(lang, "Stage")} {e.stage} · {stage && t(lang, stage.label)}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold">
                  {t(lang, EVENTS[e.event_type]?.label ?? e.event_type)}
                </span>
                <span className="text-sm text-muted">
                  {fmtDate(lang, e.occurred_at)}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span>
                  {t(lang, "by")}{" "}
                  <span className="font-medium">{e.organisation.name}</span>{" "}
                  <span className="text-muted">
                    ({t(lang, ROLE_LABELS[e.organisation.role])})
                  </span>
                </span>
                <ClaimBadge claim={e.claim_type} lang={lang} />
              </div>
              <p className="mt-1.5 text-sm text-ink-2">
                <KeepIds text={e.description} />
              </p>
              {e.data && (
                <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-line bg-white/60 p-3.5 text-sm sm:grid-cols-3">
                  {Object.entries(e.data).map(([k, v]) => (
                    <div key={k}>
                      <dt className="label">{t(lang, DATA_LABELS[k] ?? k)}</dt>
                      <dd
                        className={
                          k.endsWith("percent")
                            ? "font-mono text-base font-semibold"
                            : "font-medium"
                        }
                      >
                        {v}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {e.evidence && (
                <div className="mt-2.5 rounded-lg border border-line bg-white/60 p-3.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinejoin="round"
                      className="text-muted"
                      aria-hidden
                    >
                      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                      <path d="M14 3v5h5M9 13h6M9 17h4" />
                    </svg>
                    <a
                      href={`/api/evidence/${e.evidence.evidence_id}`}
                      target="_blank"
                      className="font-medium text-brand hover:underline"
                    >
                      {e.evidence.filename}
                    </a>
                    <span className="text-xs text-muted">
                      {Math.max(1, Math.round(e.evidence.size_bytes / 1024))} KB
                    </span>
                  </div>
                  <div
                    className="hash mt-1 text-muted"
                    title={t(lang, "SHA-256 fingerprint anchored in the TAR")}
                  >
                    SHA-256 {e.evidence.sha256}
                  </div>
                  <EvidenceCheck
                    expected={e.evidence.sha256}
                    filename={e.evidence.filename}
                    lang={lang}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

const BAND_COLORS = {
  ok: "bg-ok",
  warn: "bg-warn",
  info: "bg-brand",
  bad: "bg-bad",
} as const;
const BAND_TEXT = {
  ok: "text-ok",
  warn: "text-warn",
  info: "text-brand",
  bad: "text-bad",
} as const;

/** Health gauge plus the battery's story in plain words: the first thing a non-expert reads. */
/** SoH gauge with plain-language meaning. Used by the passport pages and the certificate. */
export function HealthGauge({
  p,
  previous,
  lang = "en",
  requestHref,
  size = "md",
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
  requestHref?: string;
  size?: "md" | "lg";
}) {
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);
  const health = healthReading(p, previous);
  const soh = Number(health?.event.data?.soh_percent);
  const hasSoh = health && Number.isFinite(soh);
  const band = hasSoh ? healthBand(soh) : null;
  const usable = health?.event.data?.usable_capacity_kwh;
  const big = size === "lg" ? "text-6xl" : "text-4xl";
  // Once a battery is out of service, the usual guidance no longer applies; the lab's own verdict is in the timeline.
  const retired = p.status === "end_of_life" || p.status === "recycled";
  // Gauge segments, left to right: recycling < 50 ≤ second life < 70 ≤ ageing < 80 ≤ good
  const segments = [...HEALTH_BANDS]
    .reverse()
    .map((b, i, all) => ({ ...b, width: (all[i + 1]?.min ?? 100) - b.min }));

  return (
    <div>
      <div className="label">{L("Battery health")}</div>
      {hasSoh ? (
        <>
          <div className="mt-1 flex items-baseline gap-2">
            <span
              className={`font-mono ${big} font-bold ${BAND_TEXT[band!.tone]}`}
            >
              {soh}%
            </span>
            <span className="text-sm text-muted">{L("of original")}</span>
          </div>
          {retired ? (
            <div className="mt-1 text-sm font-semibold text-ink-2">
              {L("Measured before it was retired")}
            </div>
          ) : (
            <div
              className={`mt-1 text-sm font-semibold ${BAND_TEXT[band!.tone]}`}
            >
              {L(band!.label)}
            </div>
          )}
          <div className="relative mt-3 print-exact" aria-hidden>
            <div className="flex h-2.5 overflow-hidden rounded-full">
              {segments.map((s) => (
                <div
                  key={s.min}
                  className={`${BAND_COLORS[s.tone]} ${s.tone === band!.tone ? "" : "opacity-25"}`}
                  style={{ width: `${s.width}%` }}
                />
              ))}
            </div>
            <div
              className="absolute -top-1 h-[1.1rem] w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-card"
              style={{ left: `${Math.min(100, Math.max(0, soh))}%` }}
            />
          </div>
          {/* Tick labels sit at their real positions on the scale */}
          <div
            className="relative mt-1 h-3.5 text-[0.68rem] text-muted"
            aria-hidden
          >
            {[0, 50, 70, 80, 100].map((v) => (
              <span
                key={v}
                className={`absolute ${v === 0 ? "" : v === 100 ? "-translate-x-full" : "-translate-x-1/2"}`}
                style={{ left: `${v}%` }}
              >
                {v}
              </span>
            ))}
          </div>
          <ul className="mt-2 space-y-0.5 text-xs text-muted">
            <li>
              {L("Measured by {o}, an independent lab, on {d}", {
                o: health!.event.organisation.name,
                d: fmtDate(lang, health!.event.occurred_at),
              })}
            </li>
            {usable !== undefined && (
              <li>
                {L("{u} of {n} kWh usable", {
                  u: usable,
                  n: p.battery.nominal_capacity_kwh,
                })}
              </li>
            )}
            {health!.fromPassport && (
              <li>
                <KeepIds
                  text={L("Recorded in passport {id}", {
                    id: health!.fromPassport,
                  })}
                />
              </li>
            )}
          </ul>
        </>
      ) : (
        <>
          <div className={`mt-1 font-mono ${big} font-bold text-muted`}>—</div>
          <div className="mt-1 text-sm font-semibold text-warn">
            {L("Not independently tested yet")}
          </div>
          <p className="mt-2 text-xs text-muted">
            {L(
              "Before buying, ask for an independent health test. It will appear here, anchored on-chain.",
            )}
          </p>
          {requestHref && (
            <a
              href={requestHref}
              className="no-print btn btn-primary btn-sm mt-3"
            >
              {L("Request a test")} ↓
            </a>
          )}
        </>
      )}
    </div>
  );
}

export function StoryList({
  p,
  previous,
  lang = "en",
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
}) {
  return (
    <ul className="mt-2 space-y-1.5 text-[0.95rem] leading-snug">
      {batteryStory(p, lang, previous).map((s) => (
        <li key={s} className="flex gap-2">
          <span
            className="mt-[0.55rem] h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
            aria-hidden
          />
          <span>
            <KeepIds text={s} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Health gauge plus the battery's story in plain words: the first thing a non-expert reads. */
export function AtAGlance({
  p,
  previous,
  lang = "en",
  requestHref,
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
  requestHref?: string;
}) {
  return (
    <div className="grid gap-5 p-5 sm:grid-cols-[minmax(0,15rem)_1fr]">
      <HealthGauge
        p={p}
        previous={previous}
        lang={lang}
        requestHref={requestHref}
      />
      <div className="sm:border-l sm:border-line sm:pl-5">
        <div className="label">{t(lang, "Its story in short")}</div>
        <StoryList p={p} previous={previous} lang={lang} />
        <p className="mt-3 text-xs text-muted">
          {t(
            lang,
            "Written automatically from the anchored record. The full evidence is below.",
          )}
        </p>
      </div>
    </div>
  );
}

export function Insights({ p, lang = "en" }: { p: Passport; lang?: Lang }) {
  const tone = {
    ok: "bg-ok text-white",
    warn: "bg-warn text-white",
    info: "bg-brand-soft text-brand",
  } as const;
  const icon = { ok: "✓", warn: "!", info: "i" } as const;
  return (
    <ul className="divide-y divide-line">
      {passportInsights(p, new Date(), lang).map((i) => (
        <li key={i.title} className="flex gap-3 px-5 py-3">
          <span
            className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold ${tone[i.tone]}`}
          >
            {icon[i.tone]}
          </span>
          <div>
            <div className="text-sm font-semibold">{i.title}</div>
            <div className="text-sm text-ink-2">
              <KeepIds text={i.detail} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

const RING = {
  ok: "var(--color-chart-ok)",
  warn: "var(--color-chart-warn)",
  info: "var(--color-chart-info)",
  bad: "var(--color-chart-bad)",
} as const;

/** The public passport's headline: state of health as a ring, with what it means in plain words. */
export function HealthRing({
  p,
  previous,
  lang = "en",
  requestHref,
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
  requestHref?: string;
}) {
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);
  const health = healthReading(p, previous);
  const soh = Number(health?.event.data?.soh_percent);
  const hasSoh = Boolean(health) && Number.isFinite(soh);
  const band = hasSoh ? healthBand(soh) : null;
  const usable = health?.event.data?.usable_capacity_kwh;
  const retired = p.status === "end_of_life" || p.status === "recycled";
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-4 sm:gap-5">
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 128 128"
          className="h-[104px] w-[104px] -rotate-90 sm:h-32 sm:w-32"
          aria-hidden
        >
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke="var(--color-paper)"
            strokeWidth="12"
          />
          {hasSoh && (
            <circle
              cx="64"
              cy="64"
              r={r}
              fill="none"
              stroke={RING[band!.tone]}
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={`${(Math.min(100, Math.max(0, soh)) / 100) * c} ${c}`}
            />
          )}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="text-[1.6rem] font-bold leading-none sm:text-[2rem]">
            {hasSoh ? `${soh}%` : "?"}
          </span>
          <span className="mt-1 text-[0.7rem] font-medium text-muted">
            {L("health")}
          </span>
        </div>
      </div>
      <div className="min-w-0">
        <div className="text-sm text-muted">{L("Battery health")}</div>
        {hasSoh ? (
          <>
            <div
              className={`mt-0.5 font-semibold leading-snug ${retired ? "text-ink-2" : BAND_TEXT[band!.tone]}`}
            >
              {L(retired ? "Measured before it was retired" : band!.label)}
            </div>
            <div className="mt-1.5 space-y-0.5 text-xs text-muted">
              <div>
                {L("Measured by {o}, an independent lab, on {d}", {
                  o: health!.event.organisation.name,
                  d: fmtDate(lang, health!.event.occurred_at),
                })}
              </div>
              {usable !== undefined && (
                <div>
                  {L("{u} of {n} kWh usable", {
                    u: usable,
                    n: p.battery.nominal_capacity_kwh,
                  })}
                  {health!.fromPassport && (
                    <div>
                      <KeepIds
                        text={L("Recorded in passport {id}", {
                          id: health!.fromPassport,
                        })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="mt-0.5 font-semibold text-warn">
              {L("Not independently tested yet")}
            </div>
            <p className="mt-1 text-xs text-muted">
              {L(
                "Before buying, ask for an independent health test. It will appear here, anchored on-chain.",
              )}
            </p>
            {requestHref && (
              <a
                href={requestHref}
                className="no-print btn btn-primary btn-sm mt-2.5"
              >
                {L("Request a test")}
              </a>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** The plain-language story as a short vertical timeline. */
export function StorySteps({
  p,
  previous,
  lang = "en",
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
}) {
  const steps = batteryStory(p, lang, previous);
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={s} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && (
            <span
              className="absolute left-[7px] top-5 h-[calc(100%-1rem)] w-0.5 rounded-full bg-line"
              aria-hidden
            />
          )}
          <span
            className={`z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-[3px] ${i === steps.length - 1 ? "border-brand bg-white" : "border-brand-soft bg-brand"}`}
            aria-hidden
          />
          <span className="leading-snug">
            <KeepIds text={s} />
          </span>
        </li>
      ))}
    </ol>
  );
}

/** Four headline ratings as small tiles. */
export function KeySpecs({ p, lang = "en" }: { p: Passport; lang?: Lang }) {
  const L = (s: string) => t(lang, s);
  const b = p.battery;
  const tiles: [string, string][] = [
    [L("Nominal capacity"), `${b.nominal_capacity_kwh} kWh`],
    [L("Nominal voltage"), `${b.nominal_voltage_v} V`],
    [L("Chemistry"), b.chemistry],
    [L("Mass"), `${b.mass_kg} kg`],
  ];
  return (
    <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
      {tiles.map(([k, v]) => (
        <div key={k} className="rounded-lg bg-paper px-3.5 py-3">
          <dt className="text-xs text-muted">{k}</dt>
          <dd className="mt-0.5 text-lg font-bold">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

type EuItem = { label: string; ok: boolean; value?: string };

/** The passport data points the EU Battery Regulation asks for, and whether this passport carries each one. */
export function euChecklist(
  p: Passport,
  previous?: Passport | null,
  lang: Lang = "en",
): { group: string; items: EuItem[] }[] {
  const L = (s: string) => t(lang, s);
  const b = p.battery;
  const soh = healthReading(p, previous)?.event.data?.soh_percent;
  const rc = b.recycled_content_percent;
  const groups: { group: string; items: EuItem[] }[] = [
    {
      group: L("Identity and origin"),
      items: [
        {
          label: L("Unique battery identifier"),
          ok: true,
          value: p.passport_id,
        },
        {
          label: L("Manufacturer"),
          ok: Boolean(b.manufacturer.name),
          value: b.manufacturer.name,
        },
        {
          label: L("Place and date of manufacture"),
          ok: Boolean(b.production_country && b.production_date),
          value: `${L(b.production_country)}, ${fmtDate(lang, b.production_date)}`,
        },
        {
          label: L("Battery category"),
          ok: Boolean(b.category),
          value: L(b.category),
        },
        { label: L("Weight"), ok: b.mass_kg > 0, value: `${b.mass_kg} kg` },
        {
          label: L("QR code linking to the passport"),
          ok: true,
          value: L("On the printed battery label"),
        },
      ],
    },
    {
      group: L("Composition"),
      items: [
        { label: L("Chemistry"), ok: Boolean(b.chemistry), value: b.chemistry },
        {
          label: L("Critical raw materials"),
          ok: Boolean(b.critical_raw_materials?.length),
          value: b.critical_raw_materials?.map((m) => L(m)).join(", "),
        },
        {
          label: L("Recycled content share"),
          ok: Boolean(rc && Object.keys(rc).length),
          value: rc
            ? Object.entries(rc)
                .map(([m, v]) => `${L(m[0].toUpperCase() + m.slice(1))} ${v}%`)
                .join(", ")
            : undefined,
        },
        { label: L("Hazardous substances"), ok: false },
      ],
    },
    {
      group: L("Performance and durability"),
      items: [
        {
          label: L("Rated capacity"),
          ok: b.nominal_capacity_kwh > 0,
          value: `${b.nominal_capacity_kwh} kWh`,
        },
        {
          label: L("Minimum, nominal and maximum voltage"),
          ok: b.voltage_min_v !== undefined && b.voltage_max_v !== undefined,
          value:
            b.voltage_min_v !== undefined
              ? `${b.voltage_min_v} / ${b.nominal_voltage_v} / ${b.voltage_max_v} V`
              : undefined,
        },
        {
          label: L("Expected lifetime in cycles"),
          ok: b.expected_lifetime_cycles !== undefined,
          value:
            b.expected_lifetime_cycles !== undefined
              ? `${b.expected_lifetime_cycles}`
              : undefined,
        },
      ],
    },
    {
      group: L("Sustainability"),
      items: [
        {
          label: L("Carbon footprint"),
          ok: b.carbon_footprint_kg_co2e_per_kwh !== undefined,
          value:
            b.carbon_footprint_kg_co2e_per_kwh !== undefined
              ? `${b.carbon_footprint_kg_co2e_per_kwh} kg CO₂e/kWh`
              : undefined,
        },
        { label: L("Supply-chain due diligence report"), ok: false },
      ],
    },
    {
      group: L("Use and end of life"),
      items: [
        {
          label: L("State of health"),
          ok: soh !== undefined,
          value:
            soh !== undefined ? `${soh}%` : L("Not independently tested yet"),
        },
        {
          label: L(
            "Battery status (original, repurposed, re-used, remanufactured, waste)",
          ),
          ok: Boolean(p.eu_battery_status),
          value: L(p.eu_battery_status ?? "original"),
        },
        {
          label: L("Lifecycle and use history"),
          ok: p.lifecycle_events.length > 0,
          value: t(
            lang,
            p.lifecycle_events.length === 1
              ? "{n} recorded event"
              : "{n} recorded events",
            {
              n: p.lifecycle_events.length,
            },
          ),
        },
        ...(p.lineage.previous_passport
          ? [
              {
                label: L("Link to the original battery's passport"),
                ok: true,
                value: p.lineage.previous_passport.passport_id,
              },
            ]
          : []),
      ],
    },
  ];
  return groups;
}

export function euSummary(
  p: Passport,
  previous?: Passport | null,
): { have: number; total: number } {
  const items = euChecklist(p, previous).flatMap((g) => g.items);
  return { have: items.filter((i) => i.ok).length, total: items.length };
}

export function EuCompliance({
  p,
  previous,
  lang = "en",
}: {
  p: Passport;
  previous?: Passport | null;
  lang?: Lang;
}) {
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);
  const groups = euChecklist(p, previous, lang);
  const { have, total } = euSummary(p, previous);
  return (
    <div className="space-y-5 p-5">
      <div>
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold">
            {L("{have} of {total} data points present", { have, total })}
          </span>
          <span className="text-muted">
            {Math.round((have / total) * 100)}%
          </span>
        </div>
        <div className="mt-2.5 flex gap-1" aria-hidden>
          {groups
            .flatMap((g) => g.items)
            .map((i) => (
              <span
                key={i.label}
                title={i.label}
                className={`h-2 flex-1 rounded-sm ${i.ok ? "bg-ok" : "bg-line-2"}`}
              />
            ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g) => {
          const done = g.items.filter((i) => i.ok).length;
          return (
            <div
              key={g.group}
              className="rounded-lg border border-line bg-white/60 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">{g.group}</h3>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${done === g.items.length ? "bg-ok-soft text-ok" : "bg-paper text-ink-2"}`}
                >
                  {done}/{g.items.length}
                </span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {g.items.map((i) => (
                  <li key={i.label} className="flex gap-2.5 text-sm">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${i.ok ? "bg-ok text-white" : "border border-dashed border-line-2 text-muted"}`}
                      aria-label={i.ok ? L("present") : L("missing")}
                    >
                      {i.ok && (
                        <svg
                          width="10"
                          height="10"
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
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className={i.ok ? "" : "text-muted"}>
                        {i.label}
                      </span>
                      {i.ok && i.value ? (
                        <span className="block text-xs text-muted [overflow-wrap:anywhere]">
                          {i.value}
                        </span>
                      ) : (
                        !i.ok && (
                          <span className="block text-xs text-muted">
                            {L("Not in this passport yet")}
                          </span>
                        )
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
      <p className="rounded-lg border border-line bg-white/60 p-3.5 text-xs leading-relaxed text-ink-2">
        {L(
          "For regulators and auditors: every value above is part of the anchored record, so its fingerprint can be checked against the blockchain without trusting this website. The battery passport becomes mandatory for EV batteries from 18 February 2027. This is a simplified overview for the demo, not legal advice.",
        )}
      </p>
    </div>
  );
}
