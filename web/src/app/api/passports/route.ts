// Public, read-only JSON API for integrators (dealers, labs, marketplaces).
import { listBatteries } from "@/lib/queries";
import { publicBaseUrl } from "@/lib/server";

const CORS = { "Access-Control-Allow-Origin": "*" };

export async function GET() {
  const [rows, base] = await Promise.all([listBatteries(), publicBaseUrl()]);
  return Response.json(
    {
      passports: rows.map((r) => ({
        passport_id: r.passportId,
        tar_id: r.tarId,
        version: r.currentVersion,
        status: r.payload.status,
        eu_battery_status: r.payload.eu_battery_status,
        chemistry: r.payload.battery.chemistry,
        nominal_capacity_kwh: r.payload.battery.nominal_capacity_kwh,
        current_operator: r.payload.current_operator.name,
        url: `${base}/api/passports/${encodeURIComponent(r.passportId)}`,
      })),
    },
    { headers: CORS },
  );
}
