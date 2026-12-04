import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export const DATABASE_URL =
  process.env.DATABASE_URL ?? "postgres://veritrace:veritrace@localhost:5440/veritrace";

const g = globalThis as unknown as { __vtPg?: ReturnType<typeof postgres> };
const client = g.__vtPg ?? postgres(DATABASE_URL, { max: 5 });
if (process.env.NODE_ENV !== "production") g.__vtPg = client;

export const db = drizzle({ client, schema });
export * from "./schema";
