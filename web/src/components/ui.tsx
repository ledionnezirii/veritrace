import type { ReactNode } from "react";
import { t, type Lang } from "@/lib/i18n";
import { CLAIM_LABELS, STATUS_LABELS, type BatteryStatus, type ClaimType } from "@/lib/passport";

export function Logo({ light = false, size = 22 }: { light?: boolean; size?: number }) {
  return (
    // Text scales with `size`, so the same mark works in the header and on a 100 mm label.
    <span className="inline-flex items-center gap-[0.5em] leading-none" style={{ fontSize: size * 0.66 }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
        <rect x="1.5" y="5.5" width="18" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="20" y="9.5" width="2.5" height="5" rx="1" fill="currentColor" />
        <path d="M6 12.2l2.6 2.6 5-5.2" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="wider font-extrabold tracking-tight">VERITRACE</span>
      <span className={`rounded-[0.2em] border px-[0.3em] py-[0.2em] text-[0.65em] font-bold ${light ? "border-white/45" : "border-ink/40"}`}>EV</span>
    </span>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-4 rounded-[10px] border border-line bg-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-5 pb-1 pt-4">
      <div>
        <h2 className="wide text-[1.05rem] font-bold">{title}</h2>
        {hint && <p className="mt-0.5 text-sm text-muted">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

const STATUS_TONE: Record<BatteryStatus, string> = {
  manufactured: "text-brand",
  in_vehicle: "text-brand",
  removed: "text-warn",
  assessed: "text-ok",
  repurposed: "text-ink-2",
  second_life: "text-ok",
  end_of_life: "text-warn",
  recycled: "text-ink-2",
};

export function StatusBadge({ status, lang = "en" }: { status: BatteryStatus; lang?: Lang }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-current/25 bg-card px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {t(lang, STATUS_LABELS[status])}
    </span>
  );
}

export function ClaimBadge({ claim, lang = "en" }: { claim: ClaimType; lang?: Lang }) {
  const third = claim === "third_party_assessment";
  return (
    <span
      className={`inline-flex items-center rounded-[4px] px-1.5 py-0.5 text-[0.72rem] font-semibold ${third ? "bg-ok-soft text-ok" : "bg-paper text-ink-2"}`}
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
    <div className="border-b border-warn/20 bg-warn-soft px-4 py-1.5 text-center text-xs font-medium text-warn">
      {t(lang, "Demo environment: all batteries, organisations and measurements are fictional test data.")}
    </div>
  );
}
