// Small dashboard charts drawn with plain HTML/SVG from real passport data.
// Hover or focus any mark for its exact numbers; every series also has a text legend.

export type YearBar = { year: number; self: number; third: number };

const SERIES = [
  { key: "self", label: "Declared by the organisation", color: "var(--color-chart-info)" },
  { key: "third", label: "Independent test", color: "var(--color-chart-ok)" },
] as const;

function niceMax(n: number) {
  if (n <= 4) return 4;
  const step = n <= 10 ? 2 : n <= 25 ? 5 : 10;
  return Math.ceil(n / step) * step;
}

export function Legend({ items }: { items: { label: string; color: string; value?: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-2">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: i.color }} aria-hidden />
          {i.label}
          {i.value && <span className="font-semibold text-ink">{i.value}</span>}
        </li>
      ))}
    </ul>
  );
}

export function EventsByYear({ data }: { data: YearBar[] }) {
  const max = niceMax(Math.max(1, ...data.map((d) => d.self + d.third)));
  const ticks = [max, max / 2, 0];
  return (
    <div>
      <Legend items={SERIES.map((s) => ({ label: s.label, color: s.color }))} />
      <div className="mt-5 flex gap-3">
        <div className="flex h-44 flex-col justify-between text-right text-[11px] leading-none text-muted" aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">
              {t}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44" aria-hidden>
            {ticks.map((t, i) => (
              <div key={t} className={`absolute inset-x-0 border-t ${i === ticks.length - 1 ? "border-line-2" : "border-dashed border-line"}`} style={{ top: `${(i / (ticks.length - 1)) * 100}%` }} />
            ))}
          </div>
          <ol className="relative flex h-44 items-end gap-1" aria-label="Lifecycle events recorded per year">
            {data.map((d) => {
              const total = d.self + d.third;
              return (
                <li key={d.year} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none" aria-label={`${d.year}: ${d.self} declared, ${d.third} independent tests`}>
                  {total > 0 && (
                    <div className="flex w-full max-w-7 flex-col-reverse gap-[2px] overflow-hidden rounded-t-[4px] transition-opacity group-hover:opacity-85" style={{ height: `${(total / max) * 100}%` }}>
                      {d.self > 0 && <div style={{ flexGrow: d.self, background: SERIES[0].color }} />}
                      {d.third > 0 && <div style={{ flexGrow: d.third, background: SERIES[1].color }} />}
                    </div>
                  )}
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden w-max -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-white shadow-lg group-hover:block group-focus-visible:block">
                    <div className="font-semibold">{d.year}</div>
                    <div>{d.self} declared</div>
                    <div>{d.third} independent</div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div className="mt-2 flex gap-1 text-[11px] text-muted" aria-hidden>
            {data.map((d, i) => (
              <span key={d.year} className={`flex-1 text-center ${data.length > 8 && i % 2 ? "invisible sm:visible" : ""}`}>
                {data.length > 8 ? `’${String(d.year).slice(2)}` : d.year}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export type Slice = { label: string; count: number; color: string };

export function Donut({ slices, total, unit }: { slices: Slice[]; total: number; unit: string }) {
  const r = 58;
  const c = 2 * Math.PI * r;
  const shown = slices.filter((s) => s.count > 0);
  const gap = shown.length > 1 ? 2.5 : 0;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center xl:flex-col 2xl:flex-row">
      <div className="relative shrink-0">
        <svg width="164" height="164" viewBox="0 0 164 164" className="-rotate-90" role="img" aria-label={shown.map((s) => `${s.label}: ${s.count}`).join(", ")}>
          <circle cx="82" cy="82" r={r} fill="none" stroke="var(--color-paper)" strokeWidth="22" />
          {total > 0 &&
            shown.map((s) => {
              const len = (s.count / total) * c;
              const el = (
                <circle key={s.label} cx="82" cy="82" r={r} fill="none" stroke={s.color} strokeWidth="22" strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`} strokeDashoffset={-offset} className="transition-opacity hover:opacity-80">
                  <title>{`${s.label}: ${s.count}`}</title>
                </circle>
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <div className="text-3xl font-bold leading-none">{total}</div>
          <div className="mt-1 text-xs text-muted">{unit}</div>
        </div>
      </div>
      <ul className="grid w-full gap-2 text-sm">
        {slices.map((s) => (
          <li key={s.label} className={`flex items-center gap-2.5 ${s.count ? "" : "text-muted"}`}>
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />
            <span className="min-w-0 flex-1">{s.label}</span>
            <span className="font-semibold">{s.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BarList({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="grid gap-3.5">
      {rows.map((r) => (
        <li key={r.label} className="group text-sm" title={`${r.label}: ${r.count}`}>
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-ink-2">{r.label}</span>
            <span className="font-semibold">{r.count}</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper">
            <div className="h-full rounded-full bg-chart-info transition-opacity group-hover:opacity-80" style={{ width: `${(r.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A compact state-of-health meter for table rows: bar plus number, colour from the health band. */
export function HealthMeter({ soh, color }: { soh?: number; color?: string }) {
  if (soh === undefined) return <span className="text-xs text-muted">Not tested</span>;
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-14 overflow-hidden rounded-full bg-paper" aria-hidden>
        <span className="block h-full rounded-full" style={{ width: `${soh}%`, background: color }} />
      </span>
      <span className="font-semibold">{soh}%</span>
    </span>
  );
}
