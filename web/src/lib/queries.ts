import { and, asc, desc, eq, inArray } from "drizzle-orm";
import QRCode from "qrcode";
import { batteries, db, organisations, tarVersions, testRequests } from "@/db";
import type { Org, Passport } from "./passport";

export type BatteryRow = typeof batteries.$inferSelect & { payload: Passport };

export async function getBattery(id: string): Promise<BatteryRow | null> {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const [row] = await db.select().from(batteries).where(eq(batteries.id, id));
  return (row as BatteryRow) ?? null;
}

export async function getBatteryByPassport(passportId: string): Promise<BatteryRow | null> {
  const [row] = await db.select().from(batteries).where(eq(batteries.passportId, passportId));
  return (row as BatteryRow) ?? null;
}

export async function listBatteries(): Promise<BatteryRow[]> {
  return (await db.select().from(batteries).orderBy(desc(batteries.updatedAt))) as BatteryRow[];
}

export async function getVersions(batteryId: string) {
  const rows = await db
    .select({
      version: tarVersions.version,
      summary: tarVersions.summary,
      checksum: tarVersions.checksum,
      createdAt: tarVersions.createdAt,
      orgName: organisations.name,
    })
    .from(tarVersions)
    .leftJoin(organisations, eq(organisations.id, tarVersions.orgId))
    .where(eq(tarVersions.batteryId, batteryId))
    .orderBy(desc(tarVersions.version));
  return rows.map((r) => ({ ...r, orgName: r.orgName ?? "Unknown", createdAt: r.createdAt.toISOString() }));
}

export async function recentActivity(limit = 8) {
  return db
    .select({
      version: tarVersions.version,
      summary: tarVersions.summary,
      createdAt: tarVersions.createdAt,
      orgName: organisations.name,
      batteryId: batteries.id,
      passportId: batteries.passportId,
    })
    .from(tarVersions)
    .innerJoin(batteries, eq(batteries.id, tarVersions.batteryId))
    .leftJoin(organisations, eq(organisations.id, tarVersions.orgId))
    .orderBy(desc(tarVersions.createdAt))
    .limit(limit);
}

export async function versionCount(): Promise<number> {
  return (await db.$count(tarVersions)) as number;
}

export function qrSvg(url: string): Promise<string> {
  return QRCode.toString(url, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#111a33", light: "#ffffff" } });
}

export async function listLabs(): Promise<Org[]> {
  return (await db.select().from(organisations).where(eq(organisations.role, "assessor"))) as Org[];
}

/** Open buyer requests on one battery, without personal data: safe for the public page. */
export async function openRequestsPublic(batteryId: string) {
  return db
    .select({ createdAt: testRequests.createdAt, labName: organisations.name })
    .from(testRequests)
    .innerJoin(organisations, eq(organisations.id, testRequests.labOrgId))
    .where(and(eq(testRequests.batteryId, batteryId), eq(testRequests.status, "open")))
    .orderBy(asc(testRequests.createdAt));
}

/**
 * Open requests an organisation may see, with contact details: the lab they were sent to,
 * and the battery's current operator (who has to make the battery available).
 */
export async function requestsVisibleTo(org: Org, batteryId?: string) {
  const rows = await db
    .select({
      id: testRequests.id,
      batteryId: testRequests.batteryId,
      labOrgId: testRequests.labOrgId,
      labName: organisations.name,
      requesterName: testRequests.requesterName,
      requesterContact: testRequests.requesterContact,
      note: testRequests.note,
      createdAt: testRequests.createdAt,
      passportId: batteries.passportId,
      payload: batteries.payload,
    })
    .from(testRequests)
    .innerJoin(organisations, eq(organisations.id, testRequests.labOrgId))
    .innerJoin(batteries, eq(batteries.id, testRequests.batteryId))
    .where(and(eq(testRequests.status, "open"), batteryId ? inArray(testRequests.batteryId, [batteryId]) : undefined))
    .orderBy(asc(testRequests.createdAt));
  return rows
    .filter((r) => r.labOrgId === org.id || (r.payload as Passport).current_operator.id === org.id)
    .map(({ payload, ...r }) => ({ ...r, operatorName: (payload as Passport).current_operator.name }));
}
