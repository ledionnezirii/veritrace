// Clears all passports, versions and evidence from the app database so a demo starts clean.
// TARs already anchored stay in the Registry/chain (they are immutable); for a fully
// fresh chain too, run `docker compose down -v && docker compose up -d` from the repo root.
// Run: npm run demo:reset
import { rm } from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import { db } from "../src/db";

async function main() {
  await db.execute(sql`TRUNCATE batteries, tar_versions, evidence, settings, test_requests`);
  await rm(path.join(process.cwd(), "uploads"), { recursive: true, force: true });
  console.log("Cleared passports, versions, evidence and the stored TAR Profile id.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
