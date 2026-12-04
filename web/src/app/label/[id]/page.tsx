// Printable battery label: links the physical battery to its digital passport via QR.
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/print-button";
import { Logo } from "@/components/ui";
import { getBattery, qrSvg } from "@/lib/queries";
import { publicBaseUrl } from "@/lib/server";

export default async function LabelPage({ params }: PageProps<"/label/[id]">) {
  const { id } = await params;
  const row = await getBattery(id);
  if (!row) notFound();
  const p = row.payload;
  const b = p.battery;
  const url = `${await publicBaseUrl()}/p/${encodeURIComponent(p.passport_id)}`;
  const qr = await qrSvg(url);

  const rows: [string, string][] = [
    ["Manufacturer", `${b.manufacturer.name}, ${b.manufacturer.country}`],
    ["Model", b.model],
    ["Chemistry", b.chemistry],
    ["Capacity / voltage", `${b.nominal_capacity_kwh} kWh · ${b.nominal_voltage_v} V`],
    ["Mass", `${b.mass_kg} kg`],
    ["Manufactured", b.production_date],
    ["Battery status (EU)", p.eu_battery_status ?? "original"],
  ];

  return (
    <div className="label-page flex min-h-screen flex-col items-center justify-center gap-6 bg-paper p-6 print:block print:min-h-0 print:bg-white print:p-0">
      <div className="no-print flex items-center gap-3 text-sm text-ink-2">
        <span>Battery label · 100 × 62 mm</span>
        <PrintButton />
      </div>

      <div className="label-sheet flex w-[100mm] overflow-hidden rounded-[3mm] border-[0.6mm] border-ink bg-white text-ink">
        <div className="flex w-[38mm] shrink-0 flex-col items-center justify-center gap-[1.5mm] bg-white p-[2.5mm]">
          <div className="w-[33mm]" dangerouslySetInnerHTML={{ __html: qr }} />
          <div className="text-center text-[2.2mm] font-semibold leading-tight">Scan to view & verify</div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col border-l-[0.4mm] border-ink">
          <div className="passport-band flex items-center justify-between px-[2.5mm] py-[1.6mm] text-[2.6mm] text-white">
            <Logo light size={13} />
            <span className="text-[2mm] uppercase tracking-wider text-white/70">Battery passport</span>
          </div>
          <div className="px-[2.5mm] pt-[1.8mm]">
            <div className="text-[1.9mm] font-semibold uppercase tracking-wider text-muted">Passport ID</div>
            <div className="font-mono text-[3.5mm] font-bold leading-tight">{p.passport_id}</div>
          </div>
          <dl className="grid flex-1 grid-cols-[auto_1fr] gap-x-[2mm] gap-y-[0.5mm] px-[2.5mm] py-[1.5mm] text-[2.1mm] leading-snug">
            {rows.map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-muted">{k}</dt>
                <dd className="truncate font-medium capitalize-first">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="border-t-[0.3mm] border-line-2 px-[2.5mm] py-[1mm] font-mono text-[1.6mm] text-muted">
            {row.tarId.replace(/^urn:tar:/, "TAR ").slice(0, 38)}…
          </div>
        </div>
      </div>

      <p className="no-print max-w-md text-center text-xs text-muted">
        Fictional demo battery. The QR code opens the public passport, where the record is verified against the blockchain.
      </p>
    </div>
  );
}
