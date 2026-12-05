// Looks a passport up by its passport_id using the Registry's own search (POST /TAR/find),
// so the independent verifier never depends on the VERITRACE database.
import { getProfileTarId } from "@/lib/profile";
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
  type Data = { "@context"?: string; "@type"?: string; passport_id?: string; lifecycle_events?: { recorded_at?: string }[] };
  const found = (await res.json()) as TarRecord[];
  // Count only records of the current VERITRACE record type (its TAR Profile). Records left by an
  // earlier demo reset point to an older profile; anyone copying an ID under this type still shows up.
  const profile = await getProfileTarId();
  const ofType = found.filter((t) => (t.data as Data)?.["@context"] === profile);
  const all = profile && ofType.length ? ofType : found;
  const latest = new Map<string, { version: number; registered: string }>();
  for (const t of all) {
    const d = t.data as Data;
    if (d?.["@type"] !== "EVBatteryPassport" || d.passport_id !== q) continue;
    if ((latest.get(t.id)?.version ?? 0) >= t.version) continue;
    // When it was issued, read from the record itself: the earliest recorded event.
    const registered = (d.lifecycle_events ?? []).map((e) => e.recorded_at ?? "").filter(Boolean).sort()[0] ?? "";
    latest.set(t.id, { version: t.version, registered });
  }
  // If the same ID appears in more than one TAR, the first one issued comes first: a copy can only come later.
  const matches = [...latest]
    .sort((a, b) => a[1].registered.localeCompare(b[1].registered))
    .map(([id, { version, registered }]) => ({ id, version, registered }));
  if (!matches.length) return Response.json({ error: `No passport ${q} in the Registry` }, { status: 404 });
  return Response.json({ matches });
}
