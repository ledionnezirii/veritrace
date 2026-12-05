// Runs the full VERITRACE EV demo journey against the real Compellio Registry:
// manufacture -> sourcing -> handover -> vehicle -> maintenance -> removal ->
// independent assessment -> linked second-life passport. Also adds a second (LFP)
// battery still in its first life. Evidence PDFs are written to ./demo-evidence.
//
// Run: npm run demo:journey   (needs docker compose up + npm run setup)
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { batteries, db, organisations } from "../src/db";
import type { Org } from "../src/lib/passport";
import { addEventFor, createSecondLifeFor, registerBatteryFor, requestTestFor } from "../src/lib/service";

const EVIDENCE_DIR = path.join(process.cwd(), "demo-evidence");

/** Minimal one-page PDF, so the demo evidence opens in any viewer. */
function pdf(lines: string[]): Buffer {
  const esc = (t: string) => t.replace(/[\\()]/g, (m) => "\\" + m);
  const content = "BT /F1 12 Tf 56 780 Td 18 TL " + lines.map((l) => `(${esc(l)}) Tj T*`).join(" ") + " ET";
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => {
    offsets.push(Buffer.byteLength(out, "latin1"));
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, "latin1");
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  out += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, "latin1");
}

async function evidenceFile(name: string, lines: string[]): Promise<File> {
  const bytes = pdf(["FICTIONAL DEMONSTRATION DOCUMENT - NOT A REAL REPORT", "", ...lines]);
  await mkdir(EVIDENCE_DIR, { recursive: true });
  await writeFile(path.join(EVIDENCE_DIR, name), bytes);
  return new File([new Uint8Array(bytes)], name, { type: "application/pdf" });
}

function form(fields: Record<string, string | File>): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.append(k, v);
  return fd;
}

async function org(id: string): Promise<Org> {
  const [o] = await db.select().from(organisations).where(eq(organisations.id, id));
  if (!o) throw new Error(`Organisation ${id} missing. Run npm run db:seed first.`);
  return o as Org;
}

async function step<T>(label: string, fn: () => Promise<T>): Promise<T> {
  const t = Date.now();
  const r = await fn();
  console.log(`  ✓ ${label} (${Date.now() - t} ms)`);
  return r;
}

// Fixed passport IDs: printed labels, QR codes and the demo video keep working after every reset.
// The second-life passport follows as <id>-R1.
const DEMO_IDS = { nmc75: "VT-2021-NMC-419482", lfp60: "VT-2024-LFP-783594", nmc50: "VT-2017-NMC-572119" };

async function main() {
  const [maker, service, lab, storage] = await Promise.all([org("demo-cells"), org("arberia-ev"), org("lumi-lab"), org("dielli-storage")]);

  console.log("Battery 1: NMC 75 kWh, full first life + second life");
  const b1 = await step("Registered by Demo Cells GmbH", async () =>
    registerBatteryFor(
      maker,
      form({
        model: "DC-75 NMC Traction Pack",
        chemistry: "NMC",
        nominal_capacity_kwh: "75",
        nominal_voltage_v: "400",
        mass_kg: "480",
        production_date: "2021-03-15",
        production_country: "Germany",
        voltage_min_v: "300",
        voltage_max_v: "460",
        expected_lifetime_cycles: "2000",
        carbon_footprint_kg_co2e_per_kwh: "72",
        recycled_cobalt: "12",
        recycled_lithium: "4",
        recycled_nickel: "6",
        critical_raw_materials: "Cobalt, Lithium, Nickel, Natural graphite",
        description: "Pack assembled and passed end-of-line test. Cell lot L-2021-03-A.",
        evidence: await evidenceFile("DC-75_end-of-line-test-certificate.pdf", [
          "Demo Cells GmbH - End-of-line test certificate",
          "Model: DC-75 NMC Traction Pack, 75 kWh, 400 V",
          "Production date: 2021-03-15",
          "Insulation resistance: PASS   Capacity check: 75.4 kWh   Result: PASS",
        ]),
      }),
      { passportId: DEMO_IDS.nmc75 },
    ),
  );
  await step("Material sourcing record", () =>
    addEventFor(maker, form({ battery_id: b1, event_type: "material_sourcing", occurred_at: "2021-02-01", material: "Cobalt sulphate", supplier: "Demo Refining Ltd", origin_country: "Finland", description: "Cathode cobalt sourced from a single audited refinery." })),
  );
  await step("Handover to Arbëria EV Service", () =>
    addEventFor(maker, form({ battery_id: b1, event_type: "ownership_transfer", occurred_at: "2021-04-20", to_org: "arberia-ev", description: "Battery delivered to the vehicle operator." })),
  );
  await step("Installed in vehicle", () =>
    addEventFor(service, form({ battery_id: b1, event_type: "vehicle_installation", occurred_at: "2021-05-02", vehicle_id: "DEMO0VIN000000184", vehicle_model: "Demo compact EV", description: "Installed as the traction battery of a fleet vehicle." })),
  );
  await step("Maintenance", () =>
    addEventFor(service, form({ battery_id: b1, event_type: "maintenance", occurred_at: "2023-06-10", description: "Coolant loop service and BMS firmware update. No faults recorded." })),
  );
  await step("Removed from vehicle", () =>
    addEventFor(service, form({ battery_id: b1, event_type: "removal_from_vehicle", occurred_at: "2026-10-20", description: "Removed at vehicle end of service after 5.5 years; sent for independent testing." })),
  );
  await step("Independent assessment by Lumi Battery Lab (SoH 78%)", async () =>
    addEventFor(
      lab,
      form({
        battery_id: b1,
        event_type: "health_assessment",
        occurred_at: "2026-11-05",
        soh_percent: "78",
        soc_percent: "45",
        method: "Full capacity test (CC-CV, 0.3C) + DC internal resistance",
        usable_capacity_kwh: "58.5",
        description: "Capacity and resistance test. Suitable for second-life stationary storage.",
        evidence: await evidenceFile("Lumi-Lab_assessment-report.pdf", [
          "Lumi Battery Lab - Battery health assessment report",
          "Battery: DC-75 NMC Traction Pack",
          "Method: Full capacity test (CC-CV, 0.3C) + DC internal resistance",
          "Measured usable capacity: 58.5 kWh",
          "State of Health: 78 %     State of Charge at test end: 45 %",
          "Conclusion: suitable for second-life stationary storage",
        ]),
      }),
    ),
  );
  await step("Handover to Dielli Storage Solutions", () =>
    addEventFor(service, form({ battery_id: b1, event_type: "ownership_transfer", occurred_at: "2026-11-12", to_org: "dielli-storage", description: "Sold to a second-life operator after assessment." })),
  );
  const b1r = await step("Second-life passport registered and linked", () =>
    createSecondLifeFor(storage, form({ battery_id: b1, occurred_at: "2026-11-25", new_application: "Stationary energy storage for a solar installation", usable_capacity_kwh: "58.5", description: "Repacked as a 58 kWh storage unit for a rooftop solar installation." })),
  );

  console.log("Battery 2: LFP 60 kWh, in first life");
  const b2 = await step("Registered by Demo Cells GmbH", () =>
    registerBatteryFor(maker, form({ model: "DC-60 LFP Traction Pack", chemistry: "LFP", nominal_capacity_kwh: "60", nominal_voltage_v: "350", mass_kg: "410", production_date: "2024-09-02", production_country: "Germany", voltage_min_v: "280", voltage_max_v: "400", expected_lifetime_cycles: "4000", carbon_footprint_kg_co2e_per_kwh: "61", recycled_lithium: "3", critical_raw_materials: "Lithium, Natural graphite, Phosphate rock" }), { passportId: DEMO_IDS.lfp60 }),
  );
  await step("Handover to Arbëria EV Service", () =>
    addEventFor(maker, form({ battery_id: b2, event_type: "ownership_transfer", occurred_at: "2024-10-01", to_org: "arberia-ev", description: "Battery delivered to the vehicle operator." })),
  );
  await step("Installed in vehicle", () =>
    addEventFor(service, form({ battery_id: b2, event_type: "vehicle_installation", occurred_at: "2024-10-15", vehicle_id: "DEMO0VIN000000391", vehicle_model: "Demo city EV", description: "Installed as traction battery." })),
  );
  await step("A buyer asks Lumi Battery Lab for a test (off-chain request)", async () => {
    const [{ passportId }] = await db.select({ passportId: batteries.passportId }).from(batteries).where(eq(batteries.id, b2));
    return requestTestFor(form({ passport_id: passportId, lab: "lumi-lab", name: "Arta K. (fictional buyer)", contact: "buyer@example.com", note: "I want to buy the car next week. Is the battery healthy?" }));
  });

  console.log("Battery 3: NMC 50 kWh, end of life and recycling");
  const b3 = await step("Registered by Demo Cells GmbH", () =>
    registerBatteryFor(maker, form({ model: "DC-50 NMC Traction Pack", chemistry: "NMC", nominal_capacity_kwh: "50", nominal_voltage_v: "360", mass_kg: "350", production_date: "2017-06-01", production_country: "Germany", voltage_min_v: "270", voltage_max_v: "410", expected_lifetime_cycles: "1500", critical_raw_materials: "Cobalt, Lithium, Nickel, Natural graphite" }), { passportId: DEMO_IDS.nmc50 }),
  );
  await step("Handover to Arbëria EV Service", () =>
    addEventFor(maker, form({ battery_id: b3, event_type: "ownership_transfer", occurred_at: "2017-07-10", to_org: "arberia-ev", description: "Battery delivered to the vehicle operator." })),
  );
  await step("Installed in vehicle", () =>
    addEventFor(service, form({ battery_id: b3, event_type: "vehicle_installation", occurred_at: "2017-08-01", vehicle_id: "DEMO0VIN000000027", vehicle_model: "Demo delivery van", description: "Installed as traction battery of a delivery van." })),
  );
  await step("Repair", () =>
    addEventFor(service, form({ battery_id: b3, event_type: "repair", occurred_at: "2022-02-14", description: "Module 7 replaced after a cell imbalance fault." })),
  );
  await step("Removed from vehicle", () =>
    addEventFor(service, form({ battery_id: b3, event_type: "removal_from_vehicle", occurred_at: "2026-09-15", description: "Removed after range dropped below fleet requirements." })),
  );
  await step("Independent assessment by Lumi Battery Lab (SoH 54%)", async () =>
    addEventFor(
      lab,
      form({
        battery_id: b3,
        event_type: "health_assessment",
        occurred_at: "2026-09-29",
        soh_percent: "54",
        soc_percent: "30",
        method: "Full capacity test (CC-CV, 0.3C) + DC internal resistance",
        usable_capacity_kwh: "27",
        description: "High internal resistance in several modules. Not suitable for second-life use; recycling recommended.",
        evidence: await evidenceFile("Lumi-Lab_assessment-report_DC-50.pdf", [
          "Lumi Battery Lab - Battery health assessment report",
          "Battery: DC-50 NMC Traction Pack",
          "State of Health: 54 %     Measured usable capacity: 27 kWh",
          "Conclusion: not suitable for second life - recycling recommended",
        ]),
      }),
    ),
  );
  await step("End of life declared", () =>
    addEventFor(service, form({ battery_id: b3, event_type: "end_of_life", occurred_at: "2026-10-02", description: "Declared waste battery following the laboratory recommendation." })),
  );
  await step("Handover to Rinova Recycling", () =>
    addEventFor(service, form({ battery_id: b3, event_type: "ownership_transfer", occurred_at: "2026-10-09", to_org: "rinova", description: "Collected by a licensed recycler." })),
  );
  await step("Recycled by Rinova Recycling", async () =>
    addEventFor(
      await org("rinova"),
      form({
        battery_id: b3,
        event_type: "recycling",
        occurred_at: "2026-11-18",
        recovered_materials: "Lithium, nickel, cobalt, manganese, copper, aluminium",
        recovery_rate_percent: "91",
        description: "Dismantled and processed; black mass sent to hydrometallurgical recovery.",
        evidence: await evidenceFile("Rinova_recycling-certificate_DC-50.pdf", [
          "Rinova Recycling - Certificate of recycling",
          "Battery: DC-50 NMC Traction Pack",
          "Recovered: lithium, nickel, cobalt, manganese, copper, aluminium",
          "Material recovery rate: 91 %",
        ]),
      }),
    ),
  );

  console.log(`\nDone. Open http://localhost:5016/batteries/${b1r} (second-life passport).`);
  console.log(`Evidence PDFs for the demo are in ${EVIDENCE_DIR}`);
  process.exit(0);
}

main().catch((e) => {
  console.error("\n✗", e.message ?? e);
  process.exit(1);
});
