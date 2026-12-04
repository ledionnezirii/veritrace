// Plain-language summary of a passport for buyers who are not battery experts.
// Built only from the anchored record, so it says nothing the passport does not.
import { fmtDate, t, type Lang } from "./i18n";
import { STATUS_LABELS, chronological, latestAssessment, type LifecycleEvent, type Passport } from "./passport";

/** An independent assessment, possibly recorded in an earlier passport of the same battery. */
export type HealthReading = { event: LifecycleEvent; fromPassport?: string };

export function healthReading(p: Passport, previous?: Passport | null): HealthReading | null {
  const own = latestAssessment(p);
  if (own) return { event: own };
  const inherited = previous ? latestAssessment(previous) : undefined;
  return inherited ? { event: inherited, fromPassport: previous!.passport_id } : null;
}

/** True when there is no independent result from this battery's current life in the last 12 months. */
export function needsFreshTest(reading: HealthReading | null, now = new Date()): boolean {
  if (!reading || reading.fromPassport) return true;
  return now.getTime() - new Date(reading.event.occurred_at).getTime() > 365 * 86_400_000;
}

export type HealthBand = { min: number; tone: "ok" | "warn" | "info" | "bad"; label: string };

/** Typical industry guidance on what a lithium-ion battery is suited for at a given SoH. Not a certification. */
export const HEALTH_BANDS: HealthBand[] = [
  { min: 80, tone: "ok", label: "Good for an electric vehicle" },
  { min: 70, tone: "warn", label: "Ageing: still drives, with less range" },
  { min: 50, tone: "info", label: "Best suited for a second life, such as energy storage" },
  { min: 0, tone: "bad", label: "Candidate for recycling" },
];

export function healthBand(soh: number): HealthBand {
  return HEALTH_BANDS.find((b) => soh >= b.min)!;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function batteryStory(p: Passport, lang: Lang, previous?: Passport | null): string[] {
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);
  const my = (d: string) => fmtDate(lang, d, { month: "long", year: "numeric" });
  const events = chronological(p.lifecycle_events);
  const first = (type: string) => events.find((e) => e.event_type === type);
  const last = (type: string) => events.findLast((e) => e.event_type === type);
  const b = p.battery;
  const out: string[] = [];

  out.push(L("Made by {m} in {c} in {d}.", { m: b.manufacturer.name, c: L(b.production_country), d: my(b.production_date) }));
  if (p.lineage.previous_passport) out.push(L("Its first life is recorded in passport {id}.", { id: p.lineage.previous_passport.passport_id }));

  const installed = first("vehicle_installation");
  if (installed) {
    const model = installed.data?.vehicle_model;
    out.push(
      model
        ? L("Installed in a {v} by {o} in {d}.", { v: L(String(model)), o: installed.organisation.name, d: my(installed.occurred_at) })
        : L("Installed in a vehicle by {o} in {d}.", { o: installed.organisation.name, d: my(installed.occurred_at) }),
    );
  }

  const services = events.filter((e) => ["maintenance", "repair", "inspection"].includes(e.event_type)).length;
  if (services) out.push(L(services === 1 ? "Serviced once while in use." : "Serviced {n} times while in use.", { n: services }));

  const removed = last("removal_from_vehicle");
  if (removed) {
    const years = installed ? (new Date(removed.occurred_at).getTime() - new Date(installed.occurred_at).getTime()) / 31_557_600_000 : 0;
    out.push(
      years >= 1
        ? L("Removed from the vehicle in {d}, after {y} years on the road.", { d: my(removed.occurred_at), y: Math.round(years) })
        : L("Removed from the vehicle in {d}.", { d: my(removed.occurred_at) }),
    );
  }

  const health = healthReading(p, previous);
  if (health && !health.fromPassport) {
    const e = health.event;
    out.push(L("Tested by the independent lab {o} in {d}: {s}% of its original health.", { o: e.organisation.name, d: my(e.occurred_at), s: e.data?.soh_percent ?? "?" }));
  } else if (health?.fromPassport) {
    const e = health.event;
    out.push(L("Before its second life, {o} measured {s}% of its original health.", { o: e.organisation.name, s: e.data?.soh_percent ?? "?" }));
  }

  const handovers = events.filter((e) => e.event_type === "ownership_transfer").length;
  if (handovers) out.push(L(handovers === 1 ? "Changed hands once, recorded by the holder at the time." : "Changed hands {n} times, each recorded by the holder at the time.", { n: handovers }));

  const commissioned = last("second_life_commissioning");
  if (commissioned) {
    const app = String(commissioned.data?.new_application ?? p.current_application);
    out.push(L("Now used for {a} by {o}, since {d}.", { a: lowerFirst(L(app)), o: commissioned.organisation.name, d: my(commissioned.occurred_at) }));
  }
  if (p.lineage.successor_passport) out.push(L("It was given a second life; its story continues in passport {id}.", { id: p.lineage.successor_passport.passport_id }));

  const recycled = last("recycling");
  const eol = last("end_of_life");
  if (recycled) {
    const rate = recycled.data?.recovery_rate_percent;
    out.push(
      rate !== undefined
        ? L("Recycled by {o} in {d}, recovering {r}% of its materials.", { o: recycled.organisation.name, d: my(recycled.occurred_at), r: rate })
        : L("Recycled by {o} in {d}.", { o: recycled.organisation.name, d: my(recycled.occurred_at) }),
    );
  } else if (eol) {
    out.push(L("Declared at end of life in {d}.", { d: my(eol.occurred_at) }));
  }

  if (!["repurposed", "recycled"].includes(p.status) && !commissioned) {
    out.push(L("Today: {s}, held by {o}.", { s: lowerFirst(L(STATUS_LABELS[p.status])), o: p.current_operator.name }));
  }
  return out;
}
