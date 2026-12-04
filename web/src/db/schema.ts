import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

/** Demo organisations. Every lifecycle event is submitted by one of them. */
export const organisations = pgTable("organisations", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull(), // OrgRole
  country: text("country").notNull(),
  description: text("description").notNull().default(""),
});

/**
 * One row per passport. `payload` is the latest version as anchored in the
 * Compellio Registry. It is what the UI displays, and what the verifier
 * re-hashes and compares with the on-chain checksum.
 */
export const batteries = pgTable("batteries", {
  id: uuid("id").primaryKey().defaultRandom(),
  passportId: text("passport_id").notNull().unique(),
  tarId: text("tar_id").notNull().unique(),
  currentVersion: integer("current_version").notNull(),
  payload: jsonb("payload").notNull(),
  status: text("status").notNull(),
  previousBatteryId: uuid("previous_battery_id"),
  createdByOrg: text("created_by_org").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Every TAR version the Registry returned (Registry has no history endpoint). */
export const tarVersions = pgTable("tar_versions", {
  id: uuid("id").primaryKey().defaultRandom(),
  batteryId: uuid("battery_id").notNull(),
  version: integer("version").notNull(),
  checksum: text("checksum").notNull(),
  receipt: text("receipt").notNull(),
  payloadJcs: text("payload_jcs").notNull(), // exact bytes sent to the Registry
  summary: text("summary").notNull(),
  orgId: text("org_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Evidence files are stored off-chain; only their SHA-256 goes into the TAR payload. */
export const evidence = pgTable("evidence", {
  id: uuid("id").primaryKey().defaultRandom(),
  batteryId: uuid("battery_id").notNull(),
  filename: text("filename").notNull(),
  mediaType: text("media_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  sha256: text("sha256").notNull(),
  storagePath: text("storage_path").notNull(),
  uploadedByOrg: text("uploaded_by_org").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settings = pgTable("settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});
