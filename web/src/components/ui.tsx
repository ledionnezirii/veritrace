import type { ReactNode } from "react";
import { t, type Lang } from "@/lib/i18n";
import { CLAIM_LABELS, STATUS_LABELS, type BatteryStatus, type ClaimType } from "@/lib/passport";

export function Logo({ light = false, size = 22 }: { light?: boolean; size?: number }) {
  return (
    // Text scales with `size`, so the same mark works in the sidebar and on a 100 mm label.
    <span className="inline-flex items-center gap-[0.5em] leading-none" style={{ fontSize: size * 0.68 }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={light ? "" : "text-brand"}>
        <rect x="1.5" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="20" y="9.5" width="2.5" height="5" rx="1" fill="currentColor" />
        <path d="M6 12.2l2.6 2.6 5-5.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-extrabold tracking-tight">VERITRACE</span>
      <span className={`rounded-[0.3em] px-[0.35em] py-[0.2em] text-[0.65em] font-bold ${light ? "bg-white/15" : "bg-brand text-white"}`}>EV</span>
    </span>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`shadow-card scroll-mt-4 rounded-xl border border-line bg-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 pb-1 pt-5">
      <div>
        <h2 className="text-base font-bold">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

const STATUS_TONE: Record<BatteryStatus, string> = {
  manufactured: "bg-brand-soft text-brand",
  in_vehicle: "bg-brand-soft text-brand",
  removed: "bg-warn-soft text-warn",
  assessed: "bg-ok-soft text-ok",
  repurposed: "bg-paper text-ink-2",
  second_life: "bg-ok-soft text-ok",
  end_of_life: "bg-warn-soft text-warn",
  recycled: "bg-paper text-ink-2",
};

export function StatusBadge({ status, lang = "en" }: { status: BatteryStatus; lang?: Lang }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ${STATUS_TONE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {t(lang, STATUS_LABELS[status])}
    </span>
  );
}

export function ClaimBadge({ claim, lang = "en" }: { claim: ClaimType; lang?: Lang }) {
  const third = claim === "third_party_assessment";
  return (
    <span
      className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[0.72rem] font-semibold ${third ? "bg-ok-soft text-ok" : "bg-paper text-ink-2"}`}
      title={t(lang, third ? "Submitted by an independent assessor, with a supporting report" : "A claim by the submitting organisation")}
    >
      {t(lang, CLAIM_LABELS[claim])}
    </span>
  );
}

export function Spec({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className={`mt-0.5 ${mono ? "hash" : "font-medium"}`}>{children}</div>
    </div>
  );
}

export function DemoBanner({ lang = "en" }: { lang?: Lang }) {
  return (
    <div className="bg-warn-soft px-4 py-1.5 text-center text-xs font-medium text-warn">
      {t(lang, "Demo environment: all batteries, organisations and measurements are fictional test data.")}
    </div>
  );
}

/** Keeps passport IDs such as VT-2021-NMC-786353 on one line inside running text. */
export function KeepIds({ text }: { text: string }) {
  const parts = text.split(/(VT-[A-Z0-9-]*[A-Z0-9])/);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 ? (
          <span key={i} className="whitespace-nowrap">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
