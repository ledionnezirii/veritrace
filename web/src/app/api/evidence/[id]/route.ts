import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { db, evidence } from "@/db";

export async function GET(_req: Request, ctx: RouteContext<"/api/evidence/[id]">) {
  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) return new Response("Not found", { status: 404 });
  const [row] = await db.select().from(evidence).where(eq(evidence.id, id));
  if (!row) return new Response("Not found", { status: 404 });
  const bytes = await readFile(row.storagePath).catch(() => null);
  if (!bytes) return new Response("File missing from evidence storage", { status: 410 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": row.mediaType,
      "Content-Disposition": `inline; filename="${row.filename.replace(/"/g, "")}"`,
    },
  });
}
