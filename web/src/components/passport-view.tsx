// Server components shared by the organisation console and the public passport page.
import Link from "next/link";
import { DATA_LABELS, EVENTS, ROLE_LABELS, STAGES, chronological, passportInsights, type Passport } from "@/lib/passport";
import { shortHash } from "@/lib/chain";
import { ClaimBadge, Spec } from "./ui";
import { EvidenceCheck } from "./verify";

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function Specs({ p }: { p: Passport }) {
  const b = p.battery;
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
      <Spec label="Manufacturer">{b.manufacturer.name}</Spec>
      <Spec label="Model">{b.model}</Spec>
      <Spec label="Chemistry">{b.chemistry}</Spec>
      <Spec label="Nominal capacity">{b.nominal_capacity_kwh} kWh</Spec>
      <Spec label="Nominal voltage">{b.nominal_voltage_v} V</Spec>
      <Spec label="Mass">{b.mass_kg} kg</Spec>
      <Spec label="Production date">{fmtDate(b.production_date)}</Spec>
      <Spec label="Made in">{b.production_country}</Spec>
      <Spec label="Category">{b.category}</Spec>
      <Spec label="EU battery status">
        <span className="capitalize">{p.eu_battery_status ?? "original"}</span>
      </Spec>
      {b.voltage_min_v !== undefined && b.voltage_max_v !== undefined && (
        <Spec label="Voltage range">
          {b.voltage_min_v}–{b.voltage_max_v} V
        </Spec>
      )}
      {b.expected_lifetime_cycles !== undefined && <Spec label="Expected lifetime">{b.expected_lifetime_cycles} cycles</Spec>}
      {b.carbon_footprint_kg_co2e_per_kwh !== undefined && <Spec label="Carbon footprint">{b.carbon_footprint_kg_co2e_per_kwh} kg CO₂e/kWh</Spec>}
      {b.recycled_content_percent && (
        <Spec label="Recycled content">
          {Object.entries(b.recycled_content_percent)
            .map(([m, v]) => `${m[0].toUpperCase()}${m.slice(1)} ${v}%`)
            .join(" · ")}
        </Spec>
      )}
      {b.critical_raw_materials && (
        <div className="col-span-2 sm:col-span-3">
          <Spec label="Critical raw materials">{b.critical_raw_materials.join(", ")}</Spec>
        </div>
      )}
    </div>
  );
}

export function Lineage({ p, hrefFor }: { p: Passport; hrefFor: (passportId: string) => string }) {
  const { previous_passport: prev, successor_passport: next } = p.lineage;
  if (!prev && !next) return null;
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      {prev && (
        <Link href={hrefFor(prev.passport_id)} className="flex-1 rounded-xl border border-line-2 bg-white p-3 hover:border-ink">
          <div className="label">← Original passport (first life)</div>
          <div className="font-mono text-sm font-semibold">{prev.passport_id}</div>
          <div className="hash text-muted">{shortHash(prev.tar_id.split(":").pop()!, 8)}</div>
        </Link>
      )}
      <div className="flex-1 rounded-xl border-2 border-ink bg-ink p-3 text-white">
        <div className="label !text-white/60">This passport</div>
        <div className="font-mono text-sm font-semibold">{p.passport_id}</div>
        <div className="text-xs text-white/70">{p.current_application}</div>
      </div>
      {next && (
        <Link href={hrefFor(next.passport_id)} className="flex-1 rounded-xl border border-line-2 bg-white p-3 hover:border-ink">
          <div className="label">Successor passport (second life) →</div>
          <div className="font-mono text-sm font-semibold">{next.passport_id}</div>
          <div className="hash text-muted">{shortHash(next.tar_id.split(":").pop()!, 8)}</div>
        </Link>
      )}
    </div>
  );
}

export function Timeline({ p }: { p: Passport }) {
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
                Stage {e.stage} · {stage?.label}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-semibold">{EVENTS[e.event_type]?.label ?? e.event_type}</span>
                <span className="text-sm text-muted">{fmtDate(e.occurred_at)}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <span>
                  by <span className="font-medium">{e.organisation.name}</span>{" "}
                  <span className="text-muted">({ROLE_LABELS[e.organisation.role]})</span>
                </span>
                <ClaimBadge claim={e.claim_type} />
              </div>
              <p className="mt-1.5 text-sm text-ink-2">{e.description}</p>
              {e.data && (
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-paper p-2.5 text-sm sm:grid-cols-3">
                  {Object.entries(e.data).map(([k, v]) => (
                    <div key={k}>
                      <dt className="label">{DATA_LABELS[k] ?? k}</dt>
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
                  <div className="hash mt-1 text-muted" title="SHA-256 fingerprint anchored in the TAR">
                    SHA-256 {e.evidence.sha256}
                  </div>
                  <EvidenceCheck expected={e.evidence.sha256} filename={e.evidence.filename} />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function Insights({ p }: { p: Passport }) {
  const tone = { ok: "bg-ok text-white", warn: "bg-warn text-white", info: "bg-brand-soft text-brand" } as const;
  const icon = { ok: "✓", warn: "!", info: "i" } as const;
  return (
    <ul className="divide-y divide-line">
      {passportInsights(p).map((i) => (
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
