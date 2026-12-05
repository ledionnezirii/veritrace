# VERITRACE EV

**Verifiable Digital Battery Passports for the full EV battery lifecycle**, built on the Compellio Registry API.
Submission for BlockJump Open Innovation Challenge 2: *Product passports buyers can trust*.

Every important lifecycle event has an identifiable source, supporting evidence, and a version anchored on-chain.
A buyer scans a QR code, and their own browser recomputes each record's fingerprint and checks it against the blockchain.

> All batteries, organisations and measurements in this repository are **fictional demonstration data**.

## What it does
- **Manufacturer** registers a battery. Its passport becomes a TAR (Tokenised Asset Record) in the Compellio Registry, pointing to our TAR Profile through `@context`.
- **Lifecycle events** across 7 stages are each appended as a **new TAR version**: sourcing, manufacturing, vehicle installation, maintenance, removal, handover, independent assessment, second life, recycling. Every event records the submitting organisation and whether it is **self-declared** or an **independent third-party assessment**.
- **Evidence** (for example a lab report PDF) stays off-chain. Its SHA-256 is written into the anchored record. Anyone can drop in a copy and check it.
- **Trusted handovers**: only the current operator can transfer the battery, and the full history moves with it.
- **Passport lineage**: a second-life operator registers a *new* passport that references the original TAR, and the original is closed with a forward link.
- **Verification in the browser**: `SHA-256(JCS(payload))` is compared with the checksum read directly from the TAR's smart contract (`getChecksum(n − 1)` for version n: the contract counts from 0), for the latest version and for every earlier one.
- **Independent verifier** (`/verify`) rebuilds any passport using only the Compellio Registry (`/find`, version reads) and the chain. The VERITRACE database is not involved.
- **In short**: a health gauge (independent SoH, with typical guidance: good for an EV, ageing, second life, recycling) and the battery's story in plain sentences, written automatically from the anchored record in English or Albanian. Second-life passports show the health measured in the first life.
- **Buyer checklist**: plain-language facts derived from the anchored record, such as assessment recency, evidence coverage, gaps in the history and handovers.
- **Tamper-resistant writes**: before every new version the stored copy is checked against the on-chain checksum, so an altered database row can never be re-anchored as valid. Demo tools simulate tampering and restore from the Registry.
- **Public passport in English and Albanian**: the language follows the phone's settings and can be switched with the EN | SQ toggle.
- **Request an independent test**: when a battery has no recent independent result, a buyer can ask a lab from the public page without an account. The lab and the current operator see the request in their console. When the lab records its assessment with the report, the result is anchored and the request closes on its own. Contact details stay in the database and never go on-chain. Labs can also test a battery that is still in a car (a pre-purchase check) without changing its status.
- **Battery Health Certificate** (`/certificate/<passport-id>`): a one-page A4 view of the passport (health, story, key facts, QR code and blockchain fingerprint) for dealers to hand to buyers. A live seal re-checks the record against the chain each time it is opened. Prints or saves as PDF, in English or Albanian.
- **Share with a buyer** on the public page (the phone's share sheet, or the link is copied), and an **embeddable listing badge** (`/badge/<passport-id>`, SVG) that sellers paste into used-car or battery listings. It links buyers to the verifiable passport.
- **Dashboard search and filters** by passport ID, model, operator, TAR id and status, plus "operated by us".
- **Printable QR label** for the physical battery (`/label/<id>`).
- **Public JSON API** for integrators: `GET /api/passports` and `GET /api/passports/<passport-id>`, which includes everything needed to verify the passport independently.

Blockchain anchoring proves **integrity**: the record has not changed since it was registered. It does not prove the claim is true. The UI states this openly.

## Run it locally
Requirements: Docker Desktop and Node 20+.

```bash
docker compose up -d          # Compellio Registry :6060 (the guide's :8080, remapped), Anvil chain :8545, Postgres :5440
cd web
npm install
npm run setup                 # create tables + seed the 5 demo organisations
npm run demo:journey          # optional: full demo scenario on the real Registry
npm run dev                   # http://localhost:5016
```

Other scripts: `npm run demo:fresh` (clean DB + demo data) and `npm run test:e2e` (drives every form in Chrome, 20 checks).
Testnet (Etherlink Shadownet, chain 127823): fund the wallet in `.env.testnet` from the faucet, then run `./network.sh testnet`, restart `npm run dev`, and run `npm run demo:fresh`. The scripts read `web/.env.local`, so they use the same chain as the app. On testnet the whole demo journey (3 passports, 22 versions) takes about 2 minutes and costs about 0.25 test XTZ. Every TAR contract links to the Etherlink explorer. Run `./network.sh local` to go back to Anvil.

Switch between the demo organisations with **Acting as** in the header. The QR code on each passport opens the public page `/p/<passport-id>` and uses your LAN IP, so a phone on the same Wi-Fi can scan it.

## Architecture
| Part | Tech |
|---|---|
| Web app (console + public passport) | Next.js 16, React 19, Tailwind 4 |
| Database (orgs, index of TARs and versions, evidence metadata) | PostgreSQL via Drizzle ORM |
| Registry | Compellio DCAP.Web (`ghcr.io/compellio/dcap-web`), one TAR per passport |
| Chain | Etherlink Shadownet testnet (127823) through `./network.sh testnet`, or local Anvil (31337) for offline development |
| Verification | viem (contract reads, SHA-256), `canonicalize` (RFC 8785 JCS) |

Key files:
- [web/src/lib/registry.ts](web/src/lib/registry.ts): Registry client. Writes are serialised (no parallel registrations), JSON is sent JCS-canonical, and every write is confirmed on-chain.
- [web/src/lib/service.ts](web/src/lib/service.ts): passport business rules (register, events, handover, second life).
- [web/src/components/verify.tsx](web/src/components/verify.tsx): browser-side verification and evidence checks.
- [docs/compellio-notes.md](docs/compellio-notes.md): Registry behaviour we verified (checksum, version indexing, gotchas).
