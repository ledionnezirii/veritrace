// End-to-end UI test: drives a real Chrome through the whole journey by clicking the forms,
// exactly as a judge would. Needs the dev server on :5016 and the docker stack running.
// Run: npm run test:e2e   (set CHROME_PATH if Chrome is not in the default location)
import path from "node:path";
import { chromium, type Page } from "playwright-core";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5016";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const REPORT = path.join(process.cwd(), "demo-evidence", "Lumi-Lab_assessment-report.pdf");

let passed = 0;
async function check(label: string, fn: () => Promise<unknown>) {
  const t = Date.now();
  await fn();
  passed++;
  console.log(`  ✓ ${label} (${Date.now() - t} ms)`);
}

async function actAs(page: Page, orgId: string, name: string) {
  await page.selectOption("select[name=org]", orgId);
  await page.getByText(`Signed in as ${name}`).waitFor();
}

async function recordEvent(page: Page, type: string, fill: Record<string, string> = {}, file?: string) {
  await page.selectOption("select[name=event_type]", type);
  for (const [name, value] of Object.entries(fill)) {
    const el = page.locator(`form:has(select[name=event_type]) [name=${name}]`);
    if ((await el.evaluate((n) => n.tagName)) === "SELECT") await el.selectOption(value);
    else await el.fill(value);
  }
  if (file) await page.locator("form:has(select[name=event_type]) input[name=evidence]").setInputFiles(file);
  // Wait for the anchored version count to go up. The previous event's confirmation may still be
  // on screen, and the form disappears when the battery leaves the organisation.
  const anchored = () =>
    page.evaluate(() => Number(/Anchored versions\s+(\d+)/.exec(document.body.innerText)?.[1] ?? 0));
  const before = await anchored();
  await page.getByRole("button", { name: "Record event as new TAR version" }).click();
  await page.waitForFunction(
    (prev) => Number(/Anchored versions\s+(\d+)/.exec(document.body.innerText)?.[1] ?? 0) > prev,
    before,
    { timeout: 30_000 },
  );
}

async function recordEventExpectError(page: Page, type: string, description: string, error: string) {
  await page.selectOption("select[name=event_type]", type);
  await page.locator("form:has(select[name=event_type]) [name=description]").fill(description);
  await page.getByRole("button", { name: "Record event as new TAR version" }).click();
  await page.getByText(error).waitFor({ timeout: 30_000 });
}

async function expectVerified(page: Page) {
  await page.getByText("Verified: record unchanged since anchoring").first().waitFor({ timeout: 30_000 });
}

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME, headless: process.env.HEADED !== "1" });
  const page = await browser.newPage();
  page.setDefaultTimeout(20_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  let batteryUrl = "";
  try {
    await page.goto(BASE);
    await check("Manufacturer registers a battery through the form", async () => {
      await actAs(page, "demo-cells", "Demo Cells GmbH");
      await page.goto(`${BASE}/batteries/new`);
      await page.fill("input[name=model]", "E2E Test Pack");
      await page.getByRole("button", { name: "Register battery & issue passport" }).click();
      await page.waitForURL(/\/batteries\/[0-9a-f-]{36}$/, { timeout: 40_000 });
      batteryUrl = page.url();
      await expectVerified(page);
    });
    await check("Manufacturer hands the battery over", () =>
      recordEvent(page, "ownership_transfer", { to_org: "arberia-ev", description: "E2E handover to service." }),
    );
    await check("Previous operator can no longer transfer it", async () => {
      await page.reload();
      const options = await page.locator("select[name=event_type] option").allTextContents();
      if (options.some((o) => o.includes("transfer"))) throw new Error("transfer still offered to a non-operator");
    });
    await check("Service centre installs it and removes it", async () => {
      await actAs(page, "arberia-ev", "Arbëria EV Service");
      await recordEvent(page, "vehicle_installation", { vehicle_id: "E2E0VIN0000000001", description: "E2E install." });
      await recordEvent(page, "removal_from_vehicle", { description: "E2E removal." });
    });
    await check("Events cannot be dated before production, and only the holder can retire it", async () => {
      // Bypass the browser's own date limit to prove the server enforces it too.
      await page.reload();
      const date = page.locator("form:has(select[name=event_type]) [name=occurred_at]");
      await page.selectOption("select[name=event_type]", "inspection");
      await page.locator("form:has(select[name=event_type]) [name=description]").fill("E2E backdated event.");
      await date.evaluate((n) => n.removeAttribute("min"));
      await date.fill("2001-01-01");
      await page.getByRole("button", { name: "Record event as new TAR version" }).click();
      await page.getByText("cannot be before the battery was produced").waitFor({ timeout: 30_000 });
      await page.reload();
      // A recycler may retire batteries, but not one it does not hold.
      await actAs(page, "rinova", "Rinova Recycling");
      const values = await page.locator("select[name=event_type] option").evaluateAll((os) => os.map((o) => (o as HTMLOptionElement).value));
      if (values.includes("end_of_life") || values.includes("recycling")) throw new Error("a non-holder may retire or recycle the battery");
    });
    await check("Lab submits an assessment with its report as evidence", async () => {
      await actAs(page, "lumi-lab", "Lumi Battery Lab");
      await recordEvent(page, "health_assessment", { soh_percent: "81", description: "E2E assessment." }, REPORT);
      await page.getByText("SoH 81%").first().waitFor();
    });
    await check("Service centre hands it to the second-life operator", async () => {
      await actAs(page, "arberia-ev", "Arbëria EV Service");
      await recordEvent(page, "ownership_transfer", { to_org: "dielli-storage", description: "E2E sale." });
    });
    let successorUrl = "";
    await check("Second-life operator creates the linked passport", async () => {
      await actAs(page, "dielli-storage", "Dielli Storage Solutions");
      await page.getByRole("button", { name: "Create linked second-life passport" }).click();
      await page.waitForURL((u) => /\/batteries\/[0-9a-f-]{36}$/.test(u.pathname) && u.href !== batteryUrl, { timeout: 40_000 });
      successorUrl = page.url();
      await page.getByText("Original passport (first life)").waitFor();
      await expectVerified(page);
    });
    await check("Original passport is closed and verifies at its latest version", async () => {
      await page.goto(batteryUrl);
      await page.getByText("This passport is closed").waitFor();
      await expectVerified(page);
    });
    await check("Public QR page verifies, and the evidence check accepts the real report", async () => {
      const publicUrl = await page.locator("a:has-text('Scan for public passport')").getAttribute("href");
      await page.goto(publicUrl!.replace(/^https?:\/\/[^/]+/, BASE));
      await expectVerified(page);
      await page.locator("label:has-text('Check a copy') input[type=file]").first().setInputFiles(REPORT);
      await page.getByText("Identical to the anchored evidence").waitFor();
    });
    await check("Evidence check rejects a forged report", async () => {
      await page.locator("label:has-text('Check a copy') input[type=file]").first().setInputFiles({
        name: "Lumi-Lab_assessment-report.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from("%PDF-1.4 forged report claiming SoH 95%"),
      });
      await page.getByText("Different file").waitFor();
    });
    await check("Independent verifier rebuilds the passport from the Registry", async () => {
      const tarId = await page.locator("text=/urn:tar:eip155/").last().textContent();
      await page.goto(`${BASE}/verify?id=${encodeURIComponent(tarId!.trim())}`);
      await page.getByText("Read directly from the Compellio Registry").waitFor({ timeout: 30_000 });
      await expectVerified(page);
    });
    await check("Earlier versions verify against the chain", async () => {
      await page.getByRole("button", { name: "Verify" }).last().click();
      await page.getByText("✓ matches chain").first().waitFor();
    });
    await check("Tampering with the database turns verification red", async () => {
      await page.goto(successorUrl);
      await expectVerified(page);
      await page.getByRole("button", { name: "Simulate database tampering" }).click();
      await page.getByText("Database copy altered").waitFor();
      await page.getByText("Integrity check failed").first().waitFor({ timeout: 30_000 });
    });
    await check("A tampered passport cannot be re-anchored by a new event", async () => {
      await recordEventExpectError(page, "maintenance", "E2E maintenance on tampered data.", "Refused: the stored passport no longer matches");
    });
    await check("Restore from Registry brings back the anchored record", async () => {
      await page.getByRole("button", { name: "Restore from Registry" }).click();
      await page.getByText(/Restored version \d+ from the Compellio Registry/).waitFor();
      await expectVerified(page);
    });
    await check("Printable label and JSON API respond", async () => {
      const id = successorUrl.split("/").pop();
      const label = await page.request.get(`${BASE}/label/${id}`);
      if (!label.ok() || !(await label.text()).includes("Scan to view")) throw new Error("label page failed");
      const list = await (await page.request.get(`${BASE}/api/passports`)).json();
      const one = await (await page.request.get(list.passports[0].url.replace(/^https?:\/\/[^/]+/, BASE))).json();
      if (!one.tar_id || !one.passport || !one.verification?.contract) throw new Error("JSON API incomplete");
    });
    await check("Public passport in Albanian verifies", async () => {
      const publicUrl = await page.locator("a:has-text('Scan for public passport')").getAttribute("href");
      await page.goto(publicUrl!.replace(/^https?:\/\/[^/]+/, BASE) + "?lang=sq");
      await page.getByText("E verifikuar: regjistrimi s'ka ndryshuar që nga ankorimi").waitFor({ timeout: 30_000 });
      await page.getByText("Lista e kontrollit për blerësin").waitFor();
    });
    await check("Plain-language story, inherited health, listing badge and certificate", async () => {
      // The successor passport has no assessment of its own: health comes from the first-life record.
      await page.getByText("Historia e saj shkurt").waitFor();
      await page.getByText("Para jetës së dytë, Lumi Battery Lab mati 81% të shëndetit origjinal.").waitFor();
      await page.getByText("E mirë për automjet elektrik").waitFor();
      const pid = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
      const badge = await page.request.get(`${BASE}/badge/${encodeURIComponent(pid)}`);
      const svg = await badge.text();
      if (!badge.headers()["content-type"]?.includes("image/svg+xml") || !svg.includes("Battery health 81%")) throw new Error("badge missing health");
      const cert = await (await page.request.get(`${BASE}/certificate/${encodeURIComponent(pid)}?lang=en`)).text();
      if (!cert.includes("Battery Health Certificate") || !cert.includes(pid)) throw new Error("certificate page incomplete");
    });
    await check("Buyer requests an independent test from the public page", async () => {
      // Health came from the first life, so the public page offers a fresh test.
      const form = page.locator("#request-test form");
      await form.locator("select[name=lab]").selectOption("lumi-lab");
      await form.locator("[name=name]").fill("E2E Buyer");
      await form.locator("[name=contact]").fill(`e2e-${Date.now()}@example.com`);
      await form.getByRole("button", { name: "Dërgo kërkesën" }).click();
      await page.getByText("Kërkesa iu dërgua Lumi Battery Lab").waitFor({ timeout: 20_000 });
      await page.reload();
      await page.getByText(/Testi u kërkua te Lumi Battery Lab/).first().waitFor();
    });
    await check("Lab sees the request, records the test, and the request closes", async () => {
      await page.goto(BASE);
      await actAs(page, "lumi-lab", "Lumi Battery Lab");
      await page.getByText("E2E Buyer").first().waitFor();
      await page.goto(successorUrl);
      await page.getByText("Open buyer test requests").waitFor();
      await recordEvent(page, "health_assessment", { soh_percent: "79", description: "E2E second-life check requested by a buyer." }, REPORT);
      await page.getByText("Closed 1 buyer test request.").waitFor();
      // A test does not change what the battery is doing: it stays in its second life.
      await page.getByText("In second life").first().waitFor();
      await expectVerified(page);
    });
    if (errors.length) throw new Error(`Browser errors: ${errors.join(" | ")}`);
    console.log(`\nAll ${passed} checks passed. Successor passport: ${successorUrl}`);
  } catch (e) {
    await page.screenshot({ path: path.join(process.cwd(), "e2e-failure.png"), fullPage: true }).catch(() => {});
    console.error(`\n✗ Failed after ${passed} checks: ${(e as Error).message}\n  Screenshot: e2e-failure.png`);
    process.exitCode = 1;
  } finally {
    await browser.close();
  }
}

main();
