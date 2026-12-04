// TAR Profile bootstrap. No Next.js imports, so scripts can use it too.
import { eq } from "drizzle-orm";
import { db, settings } from "@/db";
import { registerTar } from "./registry";

/** TAR Profile describing our record type. Passports point to it in "@context". */
export const PROFILE_PAYLOAD = {
  "@context": {
    "@version": 1.1,
    schema: "http://schema.org/",
    xsd: "http://www.w3.org/2001/XMLSchema#",
    vt: "https://veritrace.example/ns#",
    EVBatteryPassport: "vt:EVBatteryPassport",
    passport_id: { "@id": "vt:passportId", "@type": "xsd:string" },
    battery: { "@id": "vt:battery" },
    manufacturer: { "@id": "schema:manufacturer" },
    model: { "@id": "schema:model" },
    chemistry: { "@id": "vt:cellChemistry" },
    production_date: { "@id": "schema:productionDate", "@type": "xsd:date" },
    nominal_capacity_kwh: { "@id": "vt:ratedCapacityKWh", "@type": "xsd:decimal" },
    nominal_voltage_v: { "@id": "vt:nominalVoltage", "@type": "xsd:decimal" },
    mass_kg: { "@id": "schema:weight", "@type": "xsd:decimal" },
    status: { "@id": "vt:lifecycleStatus" },
    eu_battery_status: { "@id": "vt:batteryStatus" },
    voltage_min_v: { "@id": "vt:minVoltage", "@type": "xsd:decimal" },
    voltage_max_v: { "@id": "vt:maxVoltage", "@type": "xsd:decimal" },
    expected_lifetime_cycles: { "@id": "vt:expectedLifetimeCycles", "@type": "xsd:integer" },
    carbon_footprint_kg_co2e_per_kwh: { "@id": "vt:carbonFootprintPerKWh", "@type": "xsd:decimal" },
    recycled_content_percent: { "@id": "vt:recycledContentShare" },
    critical_raw_materials: { "@id": "vt:criticalRawMaterials", "@container": "@set" },
    current_application: { "@id": "vt:currentApplication" },
    current_operator: { "@id": "vt:economicOperator" },
    lineage: { "@id": "vt:lineage" },
    previous_passport: { "@id": "vt:previousPassport" },
    successor_passport: { "@id": "vt:successorPassport" },
    lifecycle_events: { "@id": "vt:lifecycleEvent", "@container": "@list" },
    event_type: { "@id": "vt:eventType" },
    claim_type: { "@id": "vt:claimType" },
    evidence: { "@id": "vt:evidence" },
    sha256: { "@id": "vt:sha256", "@type": "xsd:hexBinary" },
  },
  "@id": "https://veritrace.example/profiles/ev-battery-passport/0.1",
  "schema:title": "VERITRACE EV Battery Passport profile v0.1",
  "schema:description":
    "Profile for EV battery lifecycle passports: identity, specifications, lifecycle events with organisation, claim type and evidence SHA-256, and passport lineage for second life. Field names follow the EU Battery Passport data attributes where applicable; this is not a claim of regulatory compliance.",
  "schema:organization": { "schema:name": "VERITRACE EV (BlockJump Challenge 2 proof of concept)" },
};

const PROFILE_KEY = "profile_tar_id";
const g = globalThis as unknown as { __vtProfile?: Promise<string> };

export function ensureProfile(): Promise<string> {
  g.__vtProfile ??= (async () => {
    const [row] = await db.select().from(settings).where(eq(settings.key, PROFILE_KEY));
    if (row) return row.value;
    const tar = await registerTar(PROFILE_PAYLOAD);
    await db.insert(settings).values({ key: PROFILE_KEY, value: tar.id }).onConflictDoNothing();
    return tar.id;
  })().catch((e) => {
    g.__vtProfile = undefined;
    throw e;
  });
  return g.__vtProfile;
}

export async function getProfileTarId(): Promise<string | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, PROFILE_KEY));
  return row?.value ?? null;
}
