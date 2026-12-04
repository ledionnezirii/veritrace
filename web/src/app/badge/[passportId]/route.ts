// Embeddable badge for marketplace listings: <a href="/p/ID"><img src="/badge/ID"></a>.
// The badge is only a pointer. Verification happens on the passport page it links to.
import { pickLang, t } from "@/lib/i18n";
import { STATUS_LABELS } from "@/lib/passport";
import { getBatteryByPassport } from "@/lib/queries";
import { healthBand, healthReading } from "@/lib/story";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const TONE = { ok: "#0f7b4f", warn: "#9a5b00", info: "#2b2f8f", bad: "#b42318" } as const;

export async function GET(req: Request, ctx: RouteContext<"/badge/[passportId]">) {
  const { passportId } = await ctx.params;
  const lang = pickLang(new URL(req.url).searchParams.get("lang"), req.headers.get("accept-language"));
  const L = (s: string, v?: Record<string, string | number>) => t(lang, s, v);
  const row = await getBatteryByPassport(decodeURIComponent(passportId));
  if (!row) return new Response("Not found", { status: 404 });

  const p = row.payload;
  const previous = p.lineage.previous_passport ? (await getBatteryByPassport(p.lineage.previous_passport.passport_id))?.payload : null;
  const reading = healthReading(p, previous);
  const soh = Number(reading?.event.data?.soh_percent);
  const hasSoh = reading && Number.isFinite(soh);
  const color = hasSoh ? TONE[healthBand(soh).tone] : "#6c7489";
  const headline = hasSoh ? L("Battery health {s}%", { s: soh }) : L("Not independently tested yet");
  const sub = `${hasSoh ? L("Independent lab") + " · " : ""}${L(STATUS_LABELS[p.status])} · ${L("tap to verify")}`;

  // Verdana is wide; estimate text widths so longer Albanian strings still fit.
  const W = Math.ceil(Math.max(124 + headline.length * 13 * 0.7, 108 + sub.length * 9.5 * 0.63, 300) + 14);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="56" viewBox="0 0 ${W} 56" role="img" aria-label="${esc(`VERITRACE EV · ${p.passport_id} · ${headline}`)}">
  <rect x="0.5" y="0.5" width="${W - 1}" height="55" rx="10" fill="#fffefb" stroke="#cfc8b8"/>
  <path d="M10.5 0.5h86v55h-86a10 10 0 0 1-10-10v-35a10 10 0 0 1 10-10z" fill="#111a33"/>
  <g transform="translate(13 15)" fill="none" stroke="#fff" stroke-width="2">
    <rect x="1" y="3" width="19" height="13" rx="3"/>
    <path d="M5.5 9.6l2.6 2.6 5.4-5.6" stroke="#8ef0b9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <rect x="34" y="22" width="2.5" height="5" rx="1" fill="#fff"/>
  <text x="13" y="45" font-family="Verdana, Arial, sans-serif" font-size="8.5" font-weight="700" fill="#fff">VERITRACE <tspan fill="#8ef0b9">EV</tspan></text>
  <text x="42" y="31" font-family="Verdana, Arial, sans-serif" font-size="8" fill="#ffffffaa">${esc(L("Passport"))}</text>
  <circle cx="113" cy="21" r="5" fill="${color}"/>
  <text x="124" y="25" font-family="Verdana, Arial, sans-serif" font-size="13" font-weight="700" fill="${color}">${esc(headline)}</text>
  <text x="108" y="43" font-family="Verdana, Arial, sans-serif" font-size="9.5" fill="#3b4560">${esc(sub)}</text>
</svg>`;

  return new Response(svg, {
    headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=300", "access-control-allow-origin": "*" },
  });
}
