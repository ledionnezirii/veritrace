// Components shared by the organisation console, the public passport and the independent verifier.
import Link from "next/link";
import { DATA_LABELS, EVENTS, ROLE_LABELS, STAGES, chronological, passportInsights, type Passport } from "@/lib/passport";
import { shortHash } from "@/lib/chain";
import { fmtDate, t, type Lang } from "@/lib/i18n";
import { ClaimBadge, Spec } from "./ui";
import { EvidenceCheck } from "./verify";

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
      <Spec label={L("Production date")}>{fmtDate(lang, b.production_date)}</Spec>
      <Spec label={L("Made in")}>{b.production_country}</Spec>
      <Spec label={L("Category")}>{L(b.category)}</Spec>
      <Spec label={L("EU battery status")}>
        <span className="capitalize-first inline-block">{L(p.eu_battery_status ?? "original")}</span>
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
      {b.carbon_footprint_kg_co2e_per_kwh !== undefined && <Spec label={L("Carbon footprint")}>{b.carbon_footprint_kg_co2e_per_kwh} kg CO₂e/kWh</Spec>}
      {b.recycled_content_percent && (
        <Spec label={L("Recycled content")}>
          {Object.entries(b.recycled_content_percent)
            .map(([m, v]) => `${L(m[0].toUpperCase() + m.slice(1))} ${v}%`)
            .join(" · ")}
        </Spec>
      )}
      {b.critical_raw_materials && (
        <div className="col-span-2 sm:col-span-3">
          <Spec label={L("Critical raw materials")}>{b.critical_raw_materials.join(", ")}</Spec>
        </div>
      )}
    </div>
  );
}

export function Lineage({ p, hrefFor, lang = "en" }: { p: Passport; hrefFor: (passportId: string) => string; lang?: Lang }) {
  const { previous_passport: prev, successor_passport: next } = p.lineage;
  if (!prev && !next) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      {prev && (
        <Link href={hrefFor(prev.passport_id)} className="flex-1 rounded-xl border border-line-2 bg-white p-3 hover:border-ink">
          <div className="label">{t(lang, "← Original passport (first life)")}</div>
          <div className="font-mono text-sm font-semibold">{prev.passport_id}</div>
          <div className="hash text-muted">{shortHash(prev.tar_id.split(":").pop()!, 8)}</div>
        </Link>
      )}
      <div className="flex-1 rounded-xl border-2 border-ink bg-ink p-3 text-white">
        <div className="label !text-white/60">{t(lang, "This passport")}</div>
        <div className="font-mono text-sm font-semibold">{p.passport_id}</div>
        <div className="text-xs text-white/70">{t(lang, p.current_application)}</div>
      </div>
      {next && (
        <Link href={hrefFor(next.passport_id)} className="flex-1 rounded-xl border border-line-2 bg-white p-3 hover:border-ink">
          <div className="label">{t(lang, "Successor passport (second life) →")}</div>
          <div className="font-mono text-sm font-semibold">{next.passport_id}</div>
          <div className="hash text-muted">{shortHash(next.tar_id.split(":").pop()!, 8)}</div>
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
            {!last && <span className="absolute left-[15px] top-8 h-[calc(100%-1.5rem)] w-px bg-line-2" aria-hidden />}
            <span className="z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-ink bg-card font-mono text-xs font-bold">{e.stage}</span>
            <div className="min-w-0 flex-1">
              <div className="label">
                {t(lang, "Stage")} {e.stage} · {stage && t(lang, stage.label)}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold">{t(lang, EVENTS[e.event_type]?.label ?? e.event_type)}</span>
                <span className="text-sm text-muted">{fmtDate(lang, e.occurred_at)}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span>
                  {t(lang, "by")} <span className="font-medium">{e.organisation.name}</span>{" "}
                  <span className="text-muted">({t(lang, ROLE_LABELS[e.organisation.role])})</span>
                </span>
                <ClaimBadge claim={e.claim_type} lang={lang} />
              </div>
              <p className="mt-1.5 text-sm text-ink-2">{e.description}</p>
              {e.data && (
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-paper p-2.5 text-sm sm:grid-cols-3">
                  {Object.entries(e.data).map(([k, v]) => (
                    <div key={k}>
                      <dt className="label">{t(lang, DATA_LABELS[k] ?? k)}</dt>
                      <dd className={k.endsWith("percent") ? "font-mono text-base font-semibold" : "font-medium"}>{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {e.evidence && (
                <div className="mt-2 rounded-lg border border-line p-2.5">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span aria-hidden>📄</span>
                    <a href={`/api/evidence/${e.evidence.evidence_id}`} target="_blank" className="font-medium text-brand underline">
                      {e.evidence.filename}
                    </a>
                    <span className="text-xs text-muted">{Math.max(1, Math.round(e.evidence.size_bytes / 1024))} KB</span>
                  </div>
                  <div className="hash mt-1 text-muted" title={t(lang, "SHA-256 fingerprint anchored in the TAR")}>
                    SHA-256 {e.evidence.sha256}
                  </div>
                  <EvidenceCheck expected={e.evidence.sha256} filename={e.evidence.filename} lang={lang} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Insights({ p, lang = "en" }: { p: Passport; lang?: Lang }) {
  const tone = { ok: "bg-ok text-white", warn: "bg-warn text-white", info: "bg-brand-soft text-brand" } as const;
  const icon = { ok: "✓", warn: "!", info: "i" } as const;
  return (
    <ul className="divide-y divide-line">
      {passportInsights(p, new Date(), lang).map((i) => (
        <li key={i.title} className="flex gap-3 px-5 py-3">
          <span className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold ${tone[i.tone]}`}>{icon[i.tone]}</span>
          <div>
            <div className="text-sm font-semibold">{i.title}</div>
            <div className="text-sm text-ink-2">{i.detail}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}
