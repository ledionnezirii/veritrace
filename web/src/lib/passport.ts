import { fmtDate, t, type Lang } from "./i18n";

// VERITRACE EV passport domain model. Shared by server and browser.

export type OrgRole = "manufacturer" | "service" | "assessor" | "second_life" | "recycler";

export type Org = { id: string; name: string; role: OrgRole; country: string; description?: string };

export const ROLE_LABELS: Record<OrgRole, string> = {
  manufacturer: "Battery manufacturer",
  service: "Vehicle operator / service centre",
  assessor: "Independent testing laboratory",
  second_life: "Second-life operator",
  recycler: "Recycler",
};

export type BatteryStatus =
  | "manufactured"
  | "in_vehicle"
  | "removed"
  | "assessed"
  | "repurposed"
  | "second_life"
  | "end_of_life"
  | "recycled";

export const STATUS_LABELS: Record<BatteryStatus, string> = {
  manufactured: "Manufactured",
  in_vehicle: "In vehicle",
  removed: "Removed from vehicle",
  assessed: "Assessed",
  repurposed: "Repurposed",
  second_life: "In second life",
  end_of_life: "End of life",
  recycled: "Recycled",
};

/** The seven lifecycle stages from the proposal. */
export const STAGES = [
  { n: 1, label: "Raw materials & sourcing" },
  { n: 2, label: "Manufacturing" },
  { n: 3, label: "Vehicle installation" },
  { n: 4, label: "First-life operation" },
  { n: 5, label: "Transfer & independent assessment" },
  { n: 6, label: "Second life" },
  { n: 7, label: "End of life & recycling" },
] as const;

export type EventType =
  | "material_sourcing"
  | "manufactured"
  | "factory_test"
  | "vehicle_installation"
  | "maintenance"
  | "inspection"
  | "repair"
  | "removal_from_vehicle"
  | "ownership_transfer"
  | "health_assessment"
  | "repurposed"
  | "second_life_commissioning"
  | "end_of_life"
  | "recycling";

type EventDef = {
  label: string;
  stage: number;
  roles: OrgRole[]; // who may submit it
  claim: ClaimType;
  /** Status after the event, if it changes it. */
  status?: BatteryStatus;
  /** Statuses in which the event is allowed (undefined = any active status). */
  from?: BatteryStatus[];
  fields?: ("assessment" | "vehicle" | "transfer" | "recovery" | "sourcing")[];
  evidenceRequired?: boolean;
  manual?: boolean; // false = created by the system (registration / second life)
};

export type ClaimType = "self_declared" | "third_party_assessment";

export const CLAIM_LABELS: Record<ClaimType, string> = {
  self_declared: "Self-declared by submitter",
  third_party_assessment: "Independent third-party assessment",
};

export const EVENTS: Record<EventType, EventDef> = {
  material_sourcing: { label: "Material sourcing record", stage: 1, roles: ["manufacturer"], claim: "self_declared", from: ["manufactured"], fields: ["sourcing"] },
  manufactured: { label: "Manufactured & passport issued", stage: 2, roles: ["manufacturer"], claim: "self_declared", status: "manufactured", manual: false },
  factory_test: { label: "End-of-line factory test", stage: 2, roles: ["manufacturer"], claim: "self_declared", from: ["manufactured"] },
  vehicle_installation: { label: "Installed in vehicle", stage: 3, roles: ["service"], claim: "self_declared", status: "in_vehicle", from: ["manufactured"], fields: ["vehicle"] },
  maintenance: { label: "Maintenance", stage: 4, roles: ["service", "second_life"], claim: "self_declared", from: ["in_vehicle", "second_life"] },
  inspection: { label: "Inspection", stage: 4, roles: ["service", "assessor"], claim: "self_declared", from: ["in_vehicle", "removed", "second_life"] },
  repair: { label: "Repair / module replacement", stage: 4, roles: ["service"], claim: "self_declared", from: ["in_vehicle"] },
  removal_from_vehicle: { label: "Removed from vehicle", stage: 5, roles: ["service"], claim: "self_declared", status: "removed", from: ["in_vehicle"] },
  ownership_transfer: { label: "Ownership / operator transfer", stage: 5, roles: ["service", "second_life", "manufacturer"], claim: "self_declared", fields: ["transfer"] },
  health_assessment: { label: "Independent health assessment (SoH / SoC)", stage: 5, roles: ["assessor"], claim: "third_party_assessment", status: "assessed", from: ["in_vehicle", "removed", "assessed", "second_life"], fields: ["assessment"], evidenceRequired: true },
  repurposed: { label: "Repurposed: successor passport issued", stage: 6, roles: ["second_life"], claim: "self_declared", status: "repurposed", manual: false },
  second_life_commissioning: { label: "Second-life commissioning", stage: 6, roles: ["second_life"], claim: "self_declared", status: "second_life", manual: false },
  end_of_life: { label: "End of life declared", stage: 7, roles: ["second_life", "recycler", "service"], claim: "self_declared", status: "end_of_life", from: ["assessed", "removed", "second_life"] },
  recycling: { label: "Recycled: materials recovered", stage: 7, roles: ["recycler"], claim: "self_declared", status: "recycled", from: ["end_of_life"], fields: ["recovery"] },
};

export function allowedEvents(org: Pick<Org, "id" | "role">, p: Pick<Passport, "status" | "current_operator">): EventType[] {
  if (p.status === "repurposed" || p.status === "recycled") return [];
  const isOperator = p.current_operator.id === org.id;
  return (Object.keys(EVENTS) as EventType[]).filter((t) => {
    const d = EVENTS[t];
    if (d.manual === false) return false;
    if (!d.roles.includes(org.role)) return false;
    if (d.fields?.includes("transfer") && !isOperator) return false; // only the current operator hands over
    if ((t === "end_of_life" || t === "recycling") && !isOperator) return false; // only the holder can retire or recycle it
    return !d.from || d.from.includes(p.status);
  });
}

/**
 * Status after an event. A health test does not move a battery that is still in a car
 * (a buyer's pre-purchase check) or already working in its second life.
 */
export function statusAfter(type: EventType, current: BatteryStatus): BatteryStatus {
  if (type === "health_assessment" && (current === "in_vehicle" || current === "second_life")) return current;
  return EVENTS[type].status ?? current;
}

/** Events in the order they happened (then the order they were recorded). */
export function chronological(events: LifecycleEvent[]): LifecycleEvent[] {
  return [...events].sort((a, b) => a.occurred_at.localeCompare(b.occurred_at) || a.recorded_at.localeCompare(b.recorded_at));
}

export function canCreateSecondLife(org: Pick<Org, "id" | "role">, p: Pick<Passport, "status" | "current_operator">): boolean {
  return org.role === "second_life" && p.current_operator.id === org.id && (p.status === "assessed" || p.status === "removed");
}

export type EvidenceRef = { filename: string; media_type: string; size_bytes: number; sha256: string; evidence_id: string };

export type LifecycleEvent = {
  event_id: string;
  event_type: EventType;
  stage: number;
  occurred_at: string; // YYYY-MM-DD
  recorded_at: string; // ISO timestamp
  organisation: { id: string; name: string; role: OrgRole };
  description: string;
  claim_type: ClaimType;
  data?: Record<string, string | number>;
  evidence?: EvidenceRef;
};

export type PassportRef = { tar_id: string; passport_id: string };

export type Passport = {
  "@context": string;
  "@type": "EVBatteryPassport";
  schema_version: "0.1";
  passport_id: string;
  demo_notice: string;
  battery: {
    manufacturer: { name: string; country: string };
    model: string;
    category: string;
    chemistry: string;
    production_date: string;
    production_country: string;
    nominal_capacity_kwh: number;
    nominal_voltage_v: number;
    mass_kg: number;
    // EU Battery Passport-aligned attributes (optional, declared by the manufacturer)
    voltage_min_v?: number;
    voltage_max_v?: number;
    expected_lifetime_cycles?: number;
    carbon_footprint_kg_co2e_per_kwh?: number;
    recycled_content_percent?: { cobalt?: number; lithium?: number; nickel?: number };
    critical_raw_materials?: string[];
  };
  status: BatteryStatus;
  /** Battery status vocabulary of the EU Battery Regulation passport. */
  eu_battery_status: EuBatteryStatus;
  current_application: string;
  current_operator: { id: string; name: string; role: OrgRole };
  lineage: { previous_passport: PassportRef | null; successor_passport: PassportRef | null };
  lifecycle_events: LifecycleEvent[];
};

export type EuBatteryStatus = "original" | "repurposed" | "re-used" | "remanufactured" | "waste";

export function euBatteryStatus(status: BatteryStatus): EuBatteryStatus {
  if (status === "repurposed" || status === "second_life") return "repurposed";
  if (status === "end_of_life" || status === "recycled") return "waste";
  return "original";
}

export const DEMO_NOTICE = "Fictional demonstration data for the BlockJump PoC. Not a real battery, organisation or measurement.";

export const CHEMISTRIES = ["NMC", "LFP", "NCA", "LMO", "Sodium-ion"] as const;

export function newPassportId(chemistry: string, productionDate: string): string {
  const year = productionDate.slice(0, 4) || new Date().getFullYear().toString();
  const chem = chemistry.replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 3) || "BAT";
  const n = Math.floor(Math.random() * 1_000_000).toString().padStart(6, "0");
  return `VT-${year}-${chem}-${n}`;
}

export function nextEventId(p: Pick<Passport, "lifecycle_events">): string {
  return `evt-${String(p.lifecycle_events.length + 1).padStart(3, "0")}`;
}

/** Latest independent SoH reading, if any. */
export function latestAssessment(p: Passport): LifecycleEvent | undefined {
  return [...p.lifecycle_events].reverse().find((e) => e.event_type === "health_assessment");
}

export const DATA_LABELS: Record<string, string> = {
  soh_percent: "State of Health (SoH) %",
  soc_percent: "State of Charge (SoC) %",
  method: "Assessment method",
  usable_capacity_kwh: "Measured usable capacity (kWh)",
  vehicle_id: "Vehicle identifier",
  vehicle_model: "Vehicle model",
  from_operator: "Previous operator",
  to_operator: "New operator",
  recovered_materials: "Recovered materials",
  recovery_rate_percent: "Material recovery rate %",
  new_application: "New application",
  original_passport: "Original passport",
  successor_passport: "Successor passport",
  supplier: "Supplier",
  origin_country: "Origin country",
  material: "Material",
};

export type Insight = { tone: "ok" | "warn" | "info"; title: string; detail: string };

/** Plain-language facts a buyer should know, derived only from the anchored record. */
export function passportInsights(p: Passport, now = new Date(), lang: Lang = "en"): Insight[] {
  const monthYear = (d: string) => fmtDate(lang, d, { month: "short", year: "numeric" });
  const events = chronological(p.lifecycle_events);
  const out: Insight[] = [];

  const assessments = events.filter((e) => e.claim_type === "third_party_assessment");
  const last = assessments.at(-1);
  if (last) {
    const days = Math.round((now.getTime() - new Date(last.occurred_at).getTime()) / 86_400_000);
    const age = days < 60 ? t(lang, "{n} days ago", { n: days }) : t(lang, "{n} months ago", { n: Math.round(days / 30) });
    out.push({
      tone: days <= 365 ? "ok" : "warn",
      title: t(lang, "Independently assessed {age}", { age }),
      detail:
        t(lang, "{org} measured SoH {soh}% on {date}", { org: last.organisation.name, soh: last.data?.soh_percent ?? "?", date: monthYear(last.occurred_at) }) +
        (last.evidence ? t(lang, ", report attached") : "") +
        ".",
    });
  } else if (!p.lineage.previous_passport) {
    out.push({ tone: "warn", title: t(lang, "No independent assessment yet"), detail: t(lang, "All health information so far is declared by the operators themselves.") });
  }

  const withEvidence = events.filter((e) => e.evidence).length;
  out.push({
    tone: withEvidence ? "info" : "warn",
    title:
      withEvidence === 0
        ? t(lang, "No documents attached yet")
        : withEvidence === events.length
          ? t(lang, "Every event has a supporting document")
          : t(lang, "{a} of {b} events have a supporting document", { a: withEvidence, b: events.length }),
    detail: t(lang, "Documents stay off-chain; their SHA-256 fingerprints are anchored, so any copy can be checked here."),
  });

  let gap = { months: 0, from: "", to: "" };
  for (let i = 1; i < events.length; i++) {
    const a = new Date(events[i - 1].occurred_at), b = new Date(events[i].occurred_at);
    const months = (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth();
    if (months > gap.months) gap = { months, from: events[i - 1].occurred_at, to: events[i].occurred_at };
  }
  if (gap.months >= 24) {
    out.push({
      tone: "warn",
      title: t(lang, "{y} years without records", { y: (gap.months / 12).toFixed(1) }),
      detail: t(lang, "Nothing was registered between {from} and {to}. Ask the operator about that period.", { from: monthYear(gap.from), to: monthYear(gap.to) }),
    });
  } else if (events.length > 1) {
    out.push({ tone: "ok", title: t(lang, "No long gaps in the history"), detail: t(lang, "No period of two years or more without a registered event.") });
  }

  const handovers = events.filter((e) => e.event_type === "ownership_transfer").length;
  const operators = new Set(events.map((e) => e.organisation.id)).size;
  out.push({
    tone: "info",
    title:
      handovers === 0
        ? t(lang, "No change of operator recorded")
        : handovers === 1
          ? t(lang, "Changed hands once")
          : t(lang, "Changed hands {n} times", { n: handovers }),
    detail:
      operators === 1
        ? t(lang, "All events were recorded by one organisation.")
        : t(lang, "{o} organisations recorded events. Each handover was submitted by the operator who held the battery at the time.", { o: operators }),
  });

  if (p.lineage.previous_passport) {
    out.push({
      tone: "info",
      title: t(lang, "This battery had a previous life"),
      detail: t(lang, "Its first-life history, including assessments, is in passport {id}.", { id: p.lineage.previous_passport.passport_id }),
    });
  }
  return out;
}
