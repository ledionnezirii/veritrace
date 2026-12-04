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
- **Verification in the browser**: `SHA-256(JCS(payload))` is compared with `getChecksum(version)` read directly from the TAR's smart contract, for the latest version and for every earlier one.

Blockchain anchoring proves **integrity**: the record has not changed since it was registered. It does not prove the claim is true. The UI states this openly.

## Run it locally
Requirements: Docker Desktop and Node 20+.

```bash
docker compose up -d          # Compellio Registry :6060, Anvil chain :8545, Postgres :5440
cd web
npm install
npm run setup                 # create tables + seed the 5 demo organisations
npm run demo:journey          # optional: full demo scenario on the real Registry
npm run dev                   # http://localhost:5016
```

Switch between the demo organisations with **Acting as** in the header. The QR code on each passport opens the public page `/p/<passport-id>` and uses your LAN IP, so a phone on the same Wi-Fi can scan it.

## Architecture
| Part | Tech |
|---|---|
| Web app (console + public passport) | Next.js 16, React 19, Tailwind 4 |
| Database (orgs, index of TARs and versions, evidence metadata) | PostgreSQL via Drizzle ORM |
| Registry | Compellio DCAP.Web (`ghcr.io/compellio/dcap-web`), one TAR per passport |
| Chain | Local Anvil (31337); Etherlink Shadownet testnet supported via env vars |
| Verification | viem (contract reads, SHA-256), `canonicalize` (RFC 8785 JCS) |

Key files:
- [web/src/lib/registry.ts](web/src/lib/registry.ts): Registry client. Writes are serialised (no parallel registrations), JSON is sent JCS-canonical, and every write is confirmed on-chain.
- [web/src/lib/service.ts](web/src/lib/service.ts): passport business rules (register, events, handover, second life).
- [web/src/components/verify.tsx](web/src/components/verify.tsx): browser-side verification and evidence checks.
- [docs/compellio-notes.md](docs/compellio-notes.md): Registry behaviour we verified (checksum, version indexing, gotchas).
