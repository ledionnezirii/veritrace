// One passport as JSON, with everything a third party needs to verify it without trusting us.
import { parseTarId } from "@/lib/chain";
import { getBatteryByPassport, getVersions } from "@/lib/queries";
import { REGISTRY_URL } from "@/lib/registry";
import { publicBaseUrl } from "@/lib/server";

const CORS = { "Access-Control-Allow-Origin": "*" };

export async function GET(_req: Request, ctx: RouteContext<"/api/passports/[passportId]">) {
  const { passportId } = await ctx.params;
  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) return Response.json({ error: "Passport not found" }, { status: 404, headers: CORS });

  const [versions, base] = await Promise.all([getVersions(row.id), publicBaseUrl()]);
  const { chainId, address } = parseTarId(row.tarId);
  return Response.json(
    {
      passport_id: row.passportId,
      tar_id: row.tarId,
      version: row.currentVersion,
      public_url: `${base}/p/${encodeURIComponent(row.passportId)}`,
      verification: {
        method: "SHA-256 over the RFC 8785 (JCS) canonical form of `passport` must equal getChecksum(version - 1) on the TAR contract.",
        chain_id: chainId,
        contract: address,
        registry_record: `${REGISTRY_URL}/version/${row.tarId}:${row.currentVersion}`,
        versions: versions.map((v) => ({ version: v.version, checksum: v.checksum.toLowerCase(), summary: v.summary, anchored_at: v.createdAt })),
      },
      passport: row.payload,
    },
    { headers: CORS },
  );
}
