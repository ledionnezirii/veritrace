import type { ReactNode } from "react";
import { t, type Lang } from "@/lib/i18n";
import { CLAIM_LABELS, STATUS_LABELS, type BatteryStatus, type ClaimType } from "@/lib/passport";

export function Logo({ light = false, size = 26 }: { light?: boolean; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight">
      <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
        <rect x="2" y="6" width="19" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
        <rect x="21.5" y="10.5" width="2.5" height="5" rx="1" fill="currentColor" />
        <path d="M6.5 13.2l2.6 2.6 5.4-5.6" fill="none" stroke={light ? "#8ef0b9" : "#0f7b4f"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>
        VERITRACE<span className={light ? "text-[#8ef0b9]" : "text-ok"}> EV</span>
      </span>
    </span>
  );
}

export function Card({ children, className = "", id }: { children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-4 rounded-2xl border border-line bg-card ${className}`}>
      {children}
    </section>
  );
}

export function CardHeader({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 className="font-semibold">{title}</h2>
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
  repurposed: "bg-[#ece8df] text-ink-2",
  second_life: "bg-ok-soft text-ok",
  end_of_life: "bg-warn-soft text-warn",
  recycled: "bg-[#ece8df] text-ink-2",
};

export function StatusBadge({ status, lang = "en" }: { status: BatteryStatus; lang?: Lang }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[status]}`}>
      {t(lang, STATUS_LABELS[status])}
    </span>
  );
}

export function ClaimBadge({ claim, lang = "en" }: { claim: ClaimType; lang?: Lang }) {
  const third = claim === "third_party_assessment";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.7rem] font-semibold ${
        third ? "border-ok/30 bg-ok-soft text-ok" : "border-warn/25 bg-warn-soft text-warn"
      }`}
      title={t(lang, third ? "Submitted by an independent assessor, with a supporting report" : "A claim by the submitting organisation")}
    >
      {third ? "◆" : "◇"} {t(lang, CLAIM_LABELS[claim])}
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
