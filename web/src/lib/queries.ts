import { desc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import { batteries, db, organisations, tarVersions } from "@/db";
import type { Passport } from "./passport";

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
