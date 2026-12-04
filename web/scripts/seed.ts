// Seeds the fictional demo organisations. Run: npm run db:seed
import { db, organisations } from "../src/db";

const ORGS = [
  { id: "demo-cells", name: "Demo Cells GmbH", role: "manufacturer", country: "Germany", description: "Fictional EV battery pack manufacturer." },
  { id: "arberia-ev", name: "Arbëria EV Service", role: "service", country: "Kosovo", description: "Fictional EV importer and service centre." },
  { id: "lumi-lab", name: "Lumi Battery Lab", role: "assessor", country: "Kosovo", description: "Fictional independent battery testing laboratory." },
  { id: "dielli-storage", name: "Dielli Storage Solutions", role: "second_life", country: "Kosovo", description: "Fictional second-life energy storage integrator." },
  { id: "rinova", name: "Rinova Recycling", role: "recycler", country: "Austria", description: "Fictional battery recycling operator." },
];

async function main() {
  for (const o of ORGS) {
    await db.insert(organisations).values(o).onConflictDoUpdate({ target: organisations.id, set: o });
  }
  console.log(`Seeded ${ORGS.length} demo organisations.`);
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
