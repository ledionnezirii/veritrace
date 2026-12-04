// Server-only helpers: current organisation, TAR profile bootstrap, public base URL.
import os from "node:os";
import { cookies, headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, organisations } from "@/db";
import type { Org } from "./passport";

export const ORG_COOKIE = "vt_org";
export const DEFAULT_ORG = "demo-cells";

export async function listOrgs(): Promise<Org[]> {
  return (await db.select().from(organisations)) as Org[];
}

/** Demo sign-in: the organisation the user is acting as (switchable in the header). */
export async function currentOrg(): Promise<Org> {
  const id = (await cookies()).get(ORG_COOKIE)?.value ?? DEFAULT_ORG;
  const [org] = await db.select().from(organisations).where(eq(organisations.id, id));
  if (org) return org as Org;
  const [first] = await db.select().from(organisations).limit(1);
  if (!first) throw new Error("No organisations. Run: npm run db:seed");
  return first as Org;
}

export { ensureProfile, getProfileTarId } from "./profile";

/** Base URL encoded in QR codes. Uses PUBLIC_BASE_URL, else this machine's LAN IP so phones can open it. */
export async function publicBaseUrl(): Promise<string> {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("host") ?? "localhost:5016";
  const [hostname, port = "5016"] = host.split(":");
  if (hostname !== "localhost" && hostname !== "127.0.0.1") return `http://${host}`;
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .find((i) => i && i.family === "IPv4" && !i.internal && /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(i.address));
  return `http://${lan?.address ?? hostname}:${port}`;
}
