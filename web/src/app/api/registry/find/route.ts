// Looks a passport up by its passport_id using the Registry's own search (POST /TAR/find),
// so the independent verifier never depends on the VERITRACE database.
import { REGISTRY_URL, type TarRecord } from "@/lib/registry";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (!/^[A-Za-z0-9-]{4,64}$/.test(q)) return Response.json({ error: "Enter a passport ID like VT-2021-NMC-123456" }, { status: 400 });

  const res = await fetch(`${REGISTRY_URL}/find`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ passport_id: q }),
    cache: "no-store",
  });
  if (res.status === 404) return Response.json({ error: `No passport ${q} in the Registry` }, { status: 404 });
  if (!res.ok) return Response.json({ error: `Registry search failed (HTTP ${res.status})` }, { status: 502 });

  // /find is a substring match over every stored version: keep exact passport matches, latest version per TAR.
  const all = (await res.json()) as TarRecord[];
  const latest = new Map<string, number>();
  for (const t of all) {
    const d = t.data as { "@type"?: string; passport_id?: string };
    if (d?.["@type"] === "EVBatteryPassport" && d.passport_id === q) latest.set(t.id, Math.max(latest.get(t.id) ?? 0, t.version));
  }
  const matches = [...latest].map(([id, version]) => ({ id, version }));
  if (!matches.length) return Response.json({ error: `No passport ${q} in the Registry` }, { status: 404 });
  return Response.json({ matches });
}
