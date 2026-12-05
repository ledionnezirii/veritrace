// Passport business logic, shared by Server Actions and scripts.
import { createHash, randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { and, eq } from "drizzle-orm";
import { batteries, db, evidence, organisations, tarVersions, testRequests } from "@/db";
import {
  CHEMISTRIES,
  DEMO_NOTICE,
  EVENTS,
  allowedEvents,
  canCreateSecondLife,
  euBatteryStatus,
  newPassportId,
  nextEventId,
  statusAfter,
  type EvidenceRef,
  type EventType,
  type LifecycleEvent,
  type Org,
  type Passport,
} from "./passport";
import { RegistryError, getTarVersion, onchainChecksum, registerTar, updateTar, type WriteResult } from "./registry";
import { payloadChecksum, sameHash } from "./chain";
import { ensureProfile } from "./profile";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

// One write at a time per battery. Every change reads the passport, builds the next version
// and anchors it; two at once would build both from the same old copy and lose an event.
const g = globalThis as unknown as { __batteryLocks?: Map<string, Promise<unknown>> };
const locks = (g.__batteryLocks ??= new Map());
async function withBatteryLock<T>(batteryId: string, job: () => Promise<T>): Promise<T> {
  const prev = locks.get(batteryId) ?? Promise.resolve();
  const run = prev.then(job, job);
  const tail = run.catch(() => undefined);
  locks.set(batteryId, tail);
  void tail.then(() => {
    if (locks.get(batteryId) === tail) locks.delete(batteryId);
  });
  return run;
}

function str(fd: FormData, key: string, max = 300): string {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function num(fd: FormData, key: string, min: number, max: number, label: string): number {
  const v = Number(str(fd, key));
  if (!Number.isFinite(v) || v < min || v > max) throw new UserError(`${label} must be between ${min} and ${max}.`);
  return Math.round(v * 100) / 100;
}

/** Optional number: undefined when the field is empty. */
function optNum(fd: FormData, key: string, min: number, max: number, label: string): number | undefined {
  return str(fd, key) === "" ? undefined : num(fd, key, min, max, label);
}

/** Drops undefined values so the canonical JSON has no empty keys. */
function compact<T extends Record<string, unknown>>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(typeof v === "object" && v !== null && !Array.isArray(v) && Object.keys(v).length === 0))) as T;
}

function date(fd: FormData, key: string): string {
  const v = str(fd, key, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new UserError("Please enter a valid date.");
  if (v > new Date().toISOString().slice(0, 10)) throw new UserError("The date cannot be in the future.");
  return v;
}

export class UserError extends Error {}

/** Message safe to show the user. */
export function errorMessage(e: unknown): string {
  if (e instanceof UserError || e instanceof RegistryError) return e.message;
  console.error(e);
  return `Unexpected error: ${(e as Error).message}`;
}

function orgRef(o: Org) {
  return { id: o.id, name: o.name, role: o.role };
}

async function saveEvidence(fd: FormData, batteryId: string, org: Org): Promise<EvidenceRef | undefined> {
  const file = fd.get("evidence");
  if (!(file instanceof File) || file.size === 0) return undefined;
  if (file.size > 10 * 1024 * 1024) throw new UserError("Evidence files are limited to 10 MB.");
  const bytes = Buffer.from(await file.arrayBuffer());
  const sha256 = "0x" + createHash("sha256").update(bytes).digest("hex");
  const id = randomUUID();
  const safeName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 120) || "evidence";
  await mkdir(UPLOAD_DIR, { recursive: true });
  const storagePath = path.join(UPLOAD_DIR, `${id}-${safeName}`);
  await writeFile(storagePath, bytes);
  const mediaType = file.type || "application/octet-stream";
  await db.insert(evidence).values({
    id,
    batteryId,
    filename: safeName,
    mediaType,
    sizeBytes: file.size,
    sha256,
    storagePath,
    uploadedByOrg: org.id,
  });
  return { evidence_id: id, filename: safeName, media_type: mediaType, size_bytes: file.size, sha256 };
}

async function recordVersion(batteryId: string, tar: WriteResult, summary: string, orgId: string) {
  await db.insert(tarVersions).values({
    batteryId,
    version: tar.version,
    checksum: tar.checksum,
    receipt: tar.receipt,
    payloadJcs: tar.body,
    summary,
    orgId,
  });
}

/**
 * Before building a new version on top of our stored copy, prove that copy is exactly the
 * anchored one. Otherwise a tampered database row would be re-anchored as a "valid" version.
 */
async function assertIntact(row: typeof batteries.$inferSelect): Promise<void> {
  const anchored = await onchainChecksum(row.tarId, row.currentVersion);
  if (!sameHash(payloadChecksum(row.payload), anchored)) {
    throw new UserError(
      "Refused: the stored passport no longer matches its anchored version on-chain (possible tampering). Restore it from the Registry first.",
    );
  }
}

/** Registers a new battery passport (TAR v1). Returns the battery id. */
/** `passportId` is for the demo script only (stable IDs keep printed labels and the video valid); the form never sets it. */
export async function registerBatteryFor(org: Org, fd: FormData, opts: { passportId?: string } = {}): Promise<string> {
  if (org.role !== "manufacturer") throw new UserError("Only a battery manufacturer can register a new battery.");

  const chemistry = str(fd, "chemistry", 20);
  if (!(CHEMISTRIES as readonly string[]).includes(chemistry)) throw new UserError("Choose a chemistry.");
  const model = str(fd, "model", 80);
  if (!model) throw new UserError("Model is required.");
  const productionDate = date(fd, "production_date");

  const profile = await ensureProfile();
  const passportId = opts.passportId ?? newPassportId(chemistry, productionDate);
  const [taken] = await db.select({ id: batteries.id }).from(batteries).where(eq(batteries.passportId, passportId));
  if (taken) throw new UserError(`Passport ${passportId} already exists. Each battery gets its own ID.`);
  const id = randomUUID();
  const proof = await saveEvidence(fd, id, org);

  const event: LifecycleEvent = {
    event_id: "evt-001",
    event_type: "manufactured",
    stage: EVENTS.manufactured.stage,
    occurred_at: productionDate,
    recorded_at: new Date().toISOString(),
    organisation: orgRef(org),
    description: str(fd, "description", 500) || `Battery manufactured and digital passport issued by ${org.name}.`,
    claim_type: EVENTS.manufactured.claim,
    ...(proof ? { evidence: proof } : {}),
  };

  const passport: Passport = {
    "@context": profile,
    "@type": "EVBatteryPassport",
    schema_version: "0.1",
    passport_id: passportId,
    demo_notice: DEMO_NOTICE,
    battery: {
      manufacturer: { name: org.name, country: org.country },
      model,
      category: "Electric vehicle battery",
      chemistry,
      production_date: productionDate,
      production_country: str(fd, "production_country", 60) || org.country,
      nominal_capacity_kwh: num(fd, "nominal_capacity_kwh", 1, 300, "Nominal capacity"),
      nominal_voltage_v: num(fd, "nominal_voltage_v", 12, 1200, "Nominal voltage"),
      mass_kg: num(fd, "mass_kg", 1, 2000, "Mass"),
      ...compact({
        voltage_min_v: optNum(fd, "voltage_min_v", 1, 1200, "Minimum voltage"),
        voltage_max_v: optNum(fd, "voltage_max_v", 1, 1500, "Maximum voltage"),
        expected_lifetime_cycles: optNum(fd, "expected_lifetime_cycles", 1, 20000, "Expected lifetime"),
        carbon_footprint_kg_co2e_per_kwh: optNum(fd, "carbon_footprint_kg_co2e_per_kwh", 0, 1000, "Carbon footprint"),
        recycled_content_percent: compact({
          cobalt: optNum(fd, "recycled_cobalt", 0, 100, "Recycled cobalt"),
          lithium: optNum(fd, "recycled_lithium", 0, 100, "Recycled lithium"),
          nickel: optNum(fd, "recycled_nickel", 0, 100, "Recycled nickel"),
        }),
        critical_raw_materials: str(fd, "critical_raw_materials", 300)
          ? str(fd, "critical_raw_materials", 300).split(",").map((m) => m.trim()).filter(Boolean)
          : undefined,
      }),
    },
    status: "manufactured",
    eu_battery_status: "original",
    current_application: "Electric vehicle traction battery",
    current_operator: orgRef(org),
    lineage: { previous_passport: null, successor_passport: null },
    lifecycle_events: [event],
  };

  const tar = await registerTar(passport);
  await db.insert(batteries).values({
    id,
    passportId,
    tarId: tar.id,
    currentVersion: tar.version,
    payload: passport,
    status: passport.status,
    createdByOrg: org.id,
  });
  await recordVersion(id, tar, "Passport registered", org.id);
  return id;
}

/** Appends a lifecycle event as a new TAR version. Returns a confirmation message. */
export function addEventFor(org: Org, fd: FormData): Promise<string> {
  return withBatteryLock(str(fd, "battery_id", 64), () => addEventForNow(org, fd));
}

async function addEventForNow(org: Org, fd: FormData): Promise<string> {
  const [row] = await db.select().from(batteries).where(eq(batteries.id, str(fd, "battery_id", 64)));
  if (!row) throw new UserError("Battery not found.");
  await assertIntact(row);
  const passport = row.payload as Passport;

  const type = str(fd, "event_type", 40) as EventType;
  const def = EVENTS[type];
  if (!def || !allowedEvents(org, passport).includes(type)) {
    throw new UserError(`${org.name} cannot record "${def?.label ?? type}" while the battery is ${passport.status}.`);
  }

  const data: Record<string, string | number> = {};
  let operator = passport.current_operator;
  for (const group of def.fields ?? []) {
    if (group === "assessment") {
      data.soh_percent = num(fd, "soh_percent", 0, 100, "SoH");
      data.soc_percent = num(fd, "soc_percent", 0, 100, "SoC");
      data.method = str(fd, "method", 200) || (() => { throw new UserError("Assessment method is required."); })();
      if (str(fd, "usable_capacity_kwh")) data.usable_capacity_kwh = num(fd, "usable_capacity_kwh", 0, 300, "Usable capacity");
    }
    if (group === "vehicle") {
      data.vehicle_id = str(fd, "vehicle_id", 40) || (() => { throw new UserError("Vehicle identifier is required."); })();
      data.vehicle_model = str(fd, "vehicle_model", 80);
    }
    if (group === "transfer") {
      if (org.id !== operator.id) throw new UserError(`Only the current operator (${operator.name}) can hand this battery over.`);
      const [to] = await db.select().from(organisations).where(eq(organisations.id, str(fd, "to_org", 64)));
      if (!to) throw new UserError("Choose the receiving organisation.");
      if (to.id === operator.id) throw new UserError("The receiving organisation is already the current operator.");
      data.from_operator = operator.name;
      data.to_operator = to.name;
      operator = orgRef(to as Org);
    }
    if (group === "recovery") {
      data.recovered_materials = str(fd, "recovered_materials", 200) || (() => { throw new UserError("List the recovered materials."); })();
      if (str(fd, "recovery_rate_percent")) data.recovery_rate_percent = num(fd, "recovery_rate_percent", 0, 100, "Recovery rate");
    }
    if (group === "sourcing") {
      data.material = str(fd, "material", 80) || (() => { throw new UserError("Material is required."); })();
      data.supplier = str(fd, "supplier", 120);
      data.origin_country = str(fd, "origin_country", 60);
    }
  }

  const description = str(fd, "description", 500);
  if (!description) throw new UserError("Add a short description of what happened.");
  const occurredAt = date(fd, "occurred_at");
  // Raw materials are sourced before the battery is built; everything else happens after.
  if (type !== "material_sourcing" && occurredAt < passport.battery.production_date) {
    throw new UserError(`The event date cannot be before the battery was produced (${passport.battery.production_date}).`);
  }
  const proof = await saveEvidence(fd, row.id, org);
  if (def.evidenceRequired && !proof) throw new UserError("An independent assessment must include its report as evidence.");

  const event: LifecycleEvent = {
    event_id: nextEventId(passport),
    event_type: type,
    stage: def.stage,
    occurred_at: occurredAt,
    recorded_at: new Date().toISOString(),
    organisation: orgRef(org),
    description,
    claim_type: def.claim,
    ...(Object.keys(data).length ? { data } : {}),
    ...(proof ? { evidence: proof } : {}),
  };
  const next: Passport = {
    ...passport,
    status: statusAfter(type, passport.status),
    eu_battery_status: euBatteryStatus(statusAfter(type, passport.status)),
    current_operator: operator,
    lifecycle_events: [...passport.lifecycle_events, event],
  };

  const tar = await updateTar(row.tarId, next);
  await db
    .update(batteries)
    .set({ payload: next, status: next.status, currentVersion: tar.version, updatedAt: new Date() })
    .where(eq(batteries.id, row.id));
  await recordVersion(row.id, tar, def.label, org.id);
  let closed = 0;
  if (type === "health_assessment") {
    const done = await db
      .update(testRequests)
      .set({ status: "done", fulfilledVersion: tar.version, fulfilledAt: new Date() })
      .where(and(eq(testRequests.batteryId, row.id), eq(testRequests.labOrgId, org.id), eq(testRequests.status, "open")))
      .returning({ id: testRequests.id });
    closed = done.length;
  }
  return `Recorded "${def.label}" as version ${tar.version}.` + (closed ? ` Closed ${closed} buyer test request${closed > 1 ? "s" : ""}.` : "");
}

/** Statuses in which a buyer can still ask for an independent test. */
export const TESTABLE = ["in_vehicle", "removed", "assessed", "second_life"] as const;

/** A buyer (no account) asks an independent lab to test a battery. Nothing goes on-chain. */
export async function requestTestFor(fd: FormData): Promise<string> {
  const [row] = await db.select().from(batteries).where(eq(batteries.passportId, str(fd, "passport_id", 80)));
  if (!row) throw new UserError("Battery not found.");
  const p = row.payload as Passport;
  if (!(TESTABLE as readonly string[]).includes(p.status)) throw new UserError("This battery can no longer be tested.");
  const [lab] = await db.select().from(organisations).where(eq(organisations.id, str(fd, "lab", 64)));
  if (!lab || lab.role !== "assessor") throw new UserError("Choose an independent lab.");
  const name = str(fd, "name", 80);
  const contact = str(fd, "contact", 120);
  if (!name) throw new UserError("Add your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$|^\+?[0-9 ()-]{6,20}$/.test(contact)) throw new UserError("Add an email address or phone number.");
  const open = await db
    .select({ id: testRequests.id })
    .from(testRequests)
    .where(and(eq(testRequests.batteryId, row.id), eq(testRequests.requesterContact, contact), eq(testRequests.status, "open")));
  if (open.length) throw new UserError("You already have an open request for this battery.");
  await db.insert(testRequests).values({ batteryId: row.id, labOrgId: lab.id, requesterName: name, requesterContact: contact, note: str(fd, "note", 500) });
  return lab.name;
}

/** Registers a successor passport linked to the original, then closes the original. Returns the new battery id. */
export function createSecondLifeFor(org: Org, fd: FormData): Promise<string> {
  return withBatteryLock(str(fd, "battery_id", 64), () => createSecondLifeForNow(org, fd));
}

async function createSecondLifeForNow(org: Org, fd: FormData): Promise<string> {
  const [row] = await db.select().from(batteries).where(eq(batteries.id, str(fd, "battery_id", 64)));
  if (!row) throw new UserError("Battery not found.");
  await assertIntact(row);
  const original = row.payload as Passport;
  if (org.role !== "second_life" || !["assessed", "removed"].includes(original.status)) {
    throw new UserError("Only a second-life operator can repurpose a removed or assessed battery.");
  }
  if (!canCreateSecondLife(org, original)) {
    throw new UserError(`Transfer the battery to ${org.name} first: ${original.current_operator.name} is the current operator.`);
  }
  const application = str(fd, "new_application", 120) || "Stationary energy storage";
  const occurredAt = date(fd, "occurred_at");
  if (occurredAt < original.battery.production_date) {
    throw new UserError(`The commissioning date cannot be before the battery was produced (${original.battery.production_date}).`);
  }
  const description = str(fd, "description", 500) || `Repurposed for ${application.toLowerCase()} by ${org.name}.`;

  const profile = await ensureProfile();
  const newId = randomUUID();
  const proof = await saveEvidence(fd, newId, org);
  const passportId = `${original.passport_id}-R1`;
  const originalRef = { tar_id: row.tarId, passport_id: original.passport_id };

  const successor: Passport = {
    "@context": profile,
    "@type": "EVBatteryPassport",
    schema_version: "0.1",
    passport_id: passportId,
    demo_notice: DEMO_NOTICE,
    battery: { ...original.battery, category: "Repurposed EV battery (second life)" },
    status: "second_life",
    eu_battery_status: "repurposed",
    current_application: application,
    current_operator: orgRef(org),
    lineage: { previous_passport: originalRef, successor_passport: null },
    lifecycle_events: [
      {
        event_id: "evt-001",
        event_type: "second_life_commissioning",
        stage: 6,
        occurred_at: occurredAt,
        recorded_at: new Date().toISOString(),
        organisation: orgRef(org),
        description,
        claim_type: "self_declared",
        data: {
          new_application: application,
          original_passport: original.passport_id,
          ...(str(fd, "usable_capacity_kwh") ? { usable_capacity_kwh: num(fd, "usable_capacity_kwh", 0, 300, "Usable capacity") } : {}),
        },
        ...(proof ? { evidence: proof } : {}),
      },
    ],
  };

  // Sequential by design: register the successor, then close the original with a forward link.
  const tarNew = await registerTar(successor);
  await db.insert(batteries).values({
    id: newId,
    passportId,
    tarId: tarNew.id,
    currentVersion: tarNew.version,
    payload: successor,
    status: successor.status,
    previousBatteryId: row.id,
    createdByOrg: org.id,
  });
  await recordVersion(newId, tarNew, "Second-life passport registered", org.id);

  const closed: Passport = {
    ...original,
    status: "repurposed",
    eu_battery_status: "repurposed",
    current_operator: orgRef(org),
    lineage: { ...original.lineage, successor_passport: { tar_id: tarNew.id, passport_id: passportId } },
    lifecycle_events: [
      ...original.lifecycle_events,
      {
        event_id: nextEventId(original),
        event_type: "repurposed",
        stage: 6,
        occurred_at: occurredAt,
        recorded_at: new Date().toISOString(),
        organisation: orgRef(org),
        description: `Battery repurposed for ${application.toLowerCase()}. Its lifecycle continues in successor passport ${passportId}.`,
        claim_type: "self_declared",
        data: { successor_passport: passportId, new_application: application },
      },
    ],
  };
  const tarOld = await updateTar(row.tarId, closed);
  await db
    .update(batteries)
    .set({ payload: closed, status: closed.status, currentVersion: tarOld.version, updatedAt: new Date() })
    .where(eq(batteries.id, row.id));
  await recordVersion(row.id, tarOld, "Repurposed: successor passport linked", org.id);
  return newId;
}

// ---------------------------------------------------------------------------
// Demo tools: show what verification catches. Never used by the normal flow.

export const DEMO_TOOLS = process.env.DEMO_TOOLS !== "off";

/** Edits our database copy directly (bypassing the Registry), like an insider or attacker would. */
export function simulateTampering(batteryId: string): Promise<string> {
  return withBatteryLock(batteryId, () => simulateTamperingNow(batteryId));
}

async function simulateTamperingNow(batteryId: string): Promise<string> {
  if (!DEMO_TOOLS) throw new UserError("Demo tools are disabled.");
  const [row] = await db.select().from(batteries).where(eq(batteries.id, batteryId));
  if (!row) throw new UserError("Battery not found.");
  const p = row.payload as Passport;
  const events = [...p.lifecycle_events];
  const i = events.map((e) => e.event_type).lastIndexOf("health_assessment");
  let change: string;
  let tampered: Passport;
  if (i >= 0 && typeof events[i].data?.soh_percent === "number") {
    const before = events[i].data!.soh_percent as number;
    const after = Math.min(99, before + 14);
    events[i] = { ...events[i], data: { ...events[i].data, soh_percent: after } };
    tampered = { ...p, lifecycle_events: events };
    change = `State of Health raised from ${before}% to ${after}%`;
  } else {
    const before = p.battery.nominal_capacity_kwh;
    tampered = { ...p, battery: { ...p.battery, nominal_capacity_kwh: before + 15 } };
    change = `Nominal capacity raised from ${before} to ${before + 15} kWh`;
  }
  await db.update(batteries).set({ payload: tampered }).where(eq(batteries.id, row.id));
  return `Database copy altered: ${change}. The Registry and the chain were not touched.`;
}

/** Replaces our database copy with the record held by the Registry, after checking its checksum. */
export function restoreFromRegistry(batteryId: string): Promise<string> {
  return withBatteryLock(batteryId, () => restoreFromRegistryNow(batteryId));
}

async function restoreFromRegistryNow(batteryId: string): Promise<string> {
  const [row] = await db.select().from(batteries).where(eq(batteries.id, batteryId));
  if (!row) throw new UserError("Battery not found.");
  const tar = await getTarVersion(row.tarId, row.currentVersion);
  if (!tar) throw new UserError("The Registry has no record for this version.");
  if (!sameHash(payloadChecksum(tar.data), await onchainChecksum(row.tarId, row.currentVersion))) {
    throw new UserError("The Registry record does not match the on-chain checksum; not restoring.");
  }
  await db.update(batteries).set({ payload: tar.data }).where(eq(batteries.id, row.id));
  return `Restored version ${tar.version} from the Compellio Registry.`;
}
