<div align="center">

# VERITRACE EV

**Verifiable digital battery passports for the full life of an EV battery**

Built on the Compellio Registry API · Anchored on Etherlink · Checked in the buyer's own browser

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Compellio Registry](https://img.shields.io/badge/Compellio-Registry%20API-1c1c22)
![Etherlink Shadownet](https://img.shields.io/badge/Etherlink-Shadownet%20testnet-38FF9C)
![e2e](https://img.shields.io/badge/e2e-21%20checks%20passing-2ea44f)

Submission for the **BlockJump Open Innovation Challenge 2**: *Product passports buyers can trust*.

![VERITRACE dashboard](docs/screenshots/dashboard.png)

</div>

> All batteries, organisations and measurements in this repository are **fictional demonstration data**.

## Contents

- [The problem](#the-problem)
- [What VERITRACE does](#what-veritrace-does)
- [Screenshots](#screenshots)
- [How it uses the Compellio Registry](#how-it-uses-the-compellio-registry)
- [How verification works](#how-verification-works)
- [Lifecycle and roles](#lifecycle-and-roles)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Public API](#public-api)
- [Security model and limits](#security-model-and-limits)

## The problem

Most electric cars sold in markets such as Kosovo are imported used, mainly from Germany. The battery is the most expensive part of the car, and the buyer's main fear is that its health or history is not what the seller says. Paper reports can be edited, and a seller's own database can be changed after the fact.

From **18 February 2027** the EU Battery Regulation (2023/1542) requires a digital battery passport for every EV battery. VERITRACE shows how such a passport can be trusted by a buyer who trusts neither the seller nor VERITRACE itself.

## What VERITRACE does

- **One passport per battery, one TAR per passport.** When a manufacturer registers a battery, its passport becomes a Tokenised Asset Record (TAR) in the Compellio Registry, typed by our own TAR Profile through `@context`.
- **Every lifecycle event is a new anchored version.** Sourcing, manufacturing, installation, maintenance, removal, handover, independent assessment, second life and recycling are each appended as a new TAR version. Each event records who submitted it and whether it is *self-declared* or an *independent third-party assessment*.
- **Evidence stays off-chain, its fingerprint does not.** A lab report PDF is stored privately; its SHA-256 goes into the anchored record. Anyone holding a copy can drop it on the passport and check it.
- **Controlled handovers.** Only the current operator can transfer a battery. The full history moves with it.
- **Second life with lineage.** A second-life operator issues a *new* passport that references the original TAR. The original is closed with a forward link, and the health measured in the first life carries over.
- **Verification without trusting us.** The buyer's browser recomputes the fingerprint of every version and compares it with the checksum stored in the TAR's smart contract. The independent verifier (`/verify`) rebuilds a passport from the Registry and the chain alone, without the VERITRACE database.
- **Built for buyers.** A plain-language story, a health gauge, a buyer checklist (assessment age, evidence coverage, gaps, handovers), and an EU Battery Regulation data-point overview. The public passport is available in English and Albanian.
- **Request an independent test.** A buyer can ask a lab to test a battery from the public page, without an account. When the lab records its result, the request closes automatically.
- **Tools for the market.** A one-page Battery Health Certificate for dealers, a printable QR label for the battery itself, an embeddable listing badge for used-car sites, and a public JSON API.

## Screenshots

| Battery passport (console) | Independent verifier |
|---|---|
| ![Battery page](docs/screenshots/battery.png) | ![Verifier](docs/screenshots/verifier.png) |

| Public passport on a phone | Battery Health Certificate |
|---|---|
| <img src="docs/screenshots/passport-mobile.png" alt="Public passport on a phone" width="300"> | ![Certificate](docs/screenshots/certificate.png) |

## How it uses the Compellio Registry

VERITRACE runs the official Compellio DCAP.Web image (`ghcr.io/compellio/dcap-web`). Every passport write goes through the Registry API; the app never writes to the chain itself.

| Purpose | Call | Used for |
|---|---|---|
| Register a TAR | `POST /api/v1/TAR` | TAR Profile, new passports, second-life successors |
| Add a version | `PUT /api/v1/TAR/{tarId}` | Every lifecycle event, closing a first-life passport |
| Read latest | `GET /api/v1/TAR/{tarId}` | Verification, the live Registry status in the console |
| Read a version | `GET /api/v1/TAR/version/{tarId}:{n}` | Version history, verifying every earlier version, restoring after tampering |
| Search | `POST /api/v1/TAR/find` | Independent verifier: find a passport by its ID |

Implementation details that matter:

- **Canonical JSON.** Every body is sent as RFC 8785 (JCS) canonical JSON, so `SHA-256(JCS(payload))` equals the Registry checksum equals the on-chain checksum.
- **Serialised and confirmed writes.** Writes go through a queue, and each one is confirmed on-chain (`totalVersions()`) before the app records it. A failed contract deployment on a busy testnet is retried.
- **One write per battery at a time.** Each change reads the passport, builds the next version and anchors it under a per-battery lock, so two organisations recording at once never lose an event.
- **No re-anchoring of tampered data.** Before every new version, the stored copy is checked against the on-chain checksum. An altered database row is refused and can be restored from the Registry.
- **Duplicate IDs.** If several TARs in the Registry carry the same passport ID, the verifier shows the first one issued and warns that later ones may be copies.

The Registry behaviour we verified (checksum format, 0-based on-chain indexing, edge cases) is documented in [docs/compellio-notes.md](docs/compellio-notes.md).

## How verification works

```mermaid
sequenceDiagram
    participant B as Buyer's browser
    participant R as Compellio Registry
    participant C as TAR contract (Etherlink)
    B->>R: GET TAR (latest and earlier versions)
    R-->>B: Passport JSON
    B->>B: SHA-256(JCS(passport))
    B->>C: getChecksum(n − 1), totalVersions()
    C-->>B: Anchored checksum
    B->>B: Match → "Verified: record unchanged since anchoring"
```

A match proves **integrity**: the record has not changed since it was anchored. It does not prove that every claim is true. That depends on who submitted it and the evidence attached, which is why every event shows its source and whether it is self-declared or independently assessed. The interface says this openly.

## Lifecycle and roles

The demo has five fictional organisations. Switch between them with **Acting as** in the header.

| Organisation | Role | Can record |
|---|---|---|
| Demo Cells GmbH (Germany) | Battery manufacturer | Registration, material sourcing, factory test, handover |
| Arbëria EV Service (Kosovo) | Importer and service centre | Installation, maintenance, repair, removal, handover |
| Lumi Battery Lab (Kosovo) | Independent testing laboratory | Health assessment (SoH / SoC) with its report as evidence |
| Dielli Storage Solutions (Kosovo) | Second-life operator | Second-life passport, commissioning, maintenance, end of life |
| Rinova Recycling (Austria) | Recycler | End of life, recycling with recovered materials |

Events follow seven stages: material sourcing, manufacturing, vehicle installation, use and maintenance, transfer and independent assessment, second life, and recycling. The server enforces who may record what, in which status, and that no event is dated before the battery was produced.

The demo data uses fixed passport IDs, so printed labels and QR codes stay valid after every reset:

| Passport ID | Story |
|---|---|
| `VT-2024-LFP-783594` | 60 kWh LFP battery, in a vehicle, EU status *original* |
| `VT-2021-NMC-419482` | 75 kWh NMC battery, first life closed after an independent test |
| `VT-2021-NMC-419482-R1` | Its second life as solar energy storage |
| `VT-2017-NMC-572119` | 50 kWh NMC battery, tested, retired and recycled |

## Architecture

```mermaid
flowchart LR
    subgraph App["VERITRACE (Next.js)"]
        UI["Console and public passport"]
        SVC["Passport service"]
    end
    DB[("PostgreSQL<br/>index, evidence metadata")]
    REG["Compellio Registry<br/>DCAP.Web"]
    CHAIN["Etherlink Shadownet<br/>one contract per TAR"]
    BUYER["Buyer's browser"]

    UI --> SVC
    SVC --> DB
    SVC -->|"POST / PUT TAR"| REG
    REG -->|"deploy, add checksum"| CHAIN
    BUYER -->|"read TAR"| REG
    BUYER -->|"read checksum"| CHAIN
```

| Layer | Technology |
|---|---|
| Web app (console, public passport, certificate, verifier) | Next.js 16 (App Router, Server Actions), React 19, Tailwind CSS 4, IBM Plex Sans |
| Database (organisations, TAR and version index, evidence metadata, test requests) | PostgreSQL 16 with Drizzle ORM |
| Registry | Compellio DCAP.Web, one TAR per passport, own TAR Profile |
| Blockchain | Etherlink Shadownet testnet (chain 127823), or a local Anvil chain (31337) for offline development |
| Verification | viem (contract reads and SHA-256, which also works on plain-HTTP phones), `canonicalize` (RFC 8785 JCS) |
| QR codes | `qrcode` |
| End-to-end tests | playwright-core driving a local Chrome |

The Registry API has no "list" or "history" endpoint, so PostgreSQL keeps an index of TAR ids and versions. The database is never the source of truth: everything shown as verified is checked against the chain.

## Getting started

**Requirements:** Docker Desktop, Node.js 20 or newer, and Google Chrome (only for the end-to-end tests).

```bash
git clone https://github.com/ledionnezirii/veritrace.git
cd veritrace
docker compose up -d     # Compellio Registry :6060, Anvil chain :8545, PostgreSQL :5440

cd web
npm install
npm run setup            # create the tables and the five demo organisations
npm run demo:journey     # optional: the full demo scenario on the real Registry
npm run dev              # http://localhost:5016
```

The QR code on each passport opens `/p/<passport-id>` using your LAN address, so a phone on the same Wi-Fi can scan it.

### Running on the Etherlink testnet

1. Copy [.env.example](.env.example) to `.env.testnet` in the repository root and set a throwaway wallet's private key.
2. Fund the wallet from the [Etherlink Shadownet faucet](https://shadownet.faucet.etherlink.com).
3. Run `./network.sh testnet` (Git Bash on Windows), restart `npm run dev`, then `npm run demo:fresh`.

The whole demo (four passports, 22 anchored versions) takes about two minutes and costs about 0.25 test XTZ. Every TAR links to the Etherlink explorer. Run `./network.sh local` to go back to Anvil.

## Configuration

App variables live in `web/.env.local` (see [web/.env.example](web/.env.example)). All have working local defaults.

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgres://veritrace:veritrace@localhost:5440/veritrace` | PostgreSQL connection |
| `REGISTRY_URL` | `http://localhost:6060/api/v1/TAR` | Compellio Registry API |
| `CHAIN_RPC_URL` | `http://localhost:8545` | RPC the server uses to confirm writes |
| `NEXT_PUBLIC_CHAIN_RPC_URL` | the app's `/api/rpc` proxy | RPC the buyer's browser verifies against |
| `PUBLIC_BASE_URL` | your LAN address | Base URL printed in QR codes and share links |
| `CHAIN_CONFIRM_TIMEOUT_MS` | `60000` | How long to wait for an on-chain confirmation |
| `DEMO_TOOLS` | on | Set to `off` to hide the tampering simulation |
| `CHROME_PATH` | Chrome's default Windows path | Browser used by the e2e tests |

Registry variables for the testnet live in the root `.env.testnet` (git-ignored): `DCAP_PRIVATE_KEY`, `DCAP_BLOCKCHAIN_URL`, `DCAP_BLOCKCHAIN_ID`.

## Scripts

Run from `web/`:

| Command | What it does |
|---|---|
| `npm run dev` | Development server on port 5016 |
| `npm run build` / `npm start` | Production build and server |
| `npm run setup` | Create tables and seed the demo organisations |
| `npm run demo:journey` | Register the demo batteries and record their full lifecycles |
| `npm run demo:fresh` | Reset the database, then run the demo journey |
| `npm run test:e2e` | End-to-end test of every form in Chrome |
| `npm run typecheck` / `npm run lint` | TypeScript and ESLint |

## Testing

`npm run test:e2e` drives the real app in Chrome against the real Registry and chain. Its 21 checks cover:

- registration through the form, handovers, and refusing a transfer from a previous operator
- date rules and role rules enforced on the server, not only in the browser
- an independent assessment with its report, and the second-life passport with lineage
- browser verification of the latest and every earlier version
- evidence checks that accept the real report and reject a forged one
- the independent verifier rebuilding a passport from the Registry alone
- database tampering turning verification red, refusing to re-anchor tampered data, and restoring from the Registry
- the label, JSON API, Albanian public passport, certificate and listing badge
- a buyer's test request, fulfilled by the lab and closed automatically

## Project structure

```
veritrace/
├── docker-compose.yml        Compellio Registry, Anvil chain, PostgreSQL
├── network.sh                Switch between local Anvil and Etherlink Shadownet
├── docs/
│   ├── compellio-notes.md    Registry behaviour we verified
│   ├── market-research.md    Kosovo EV market notes with sources
│   └── screenshots/
└── web/
    ├── scripts/              seed, demo journey, reset, e2e tests
    ├── demo-evidence/        fictional PDFs used as evidence in the demo
    └── src/
        ├── app/
        │   ├── (console)/    dashboard, battery page, register, verify
        │   ├── p/            public passport (QR target)
        │   ├── certificate/  Battery Health Certificate
        │   ├── label/        printable QR label
        │   ├── badge/        embeddable listing badge (SVG)
        │   └── api/          passports, evidence, registry search, RPC proxy
        ├── components/       UI, verification panel, forms, charts
        ├── db/               Drizzle schema
        └── lib/
            ├── registry.ts   Compellio Registry client
            ├── service.ts    passport business rules
            ├── passport.ts   event types, roles, status rules
            ├── profile.ts    VERITRACE TAR Profile
            ├── chain.ts      checksums, TAR ids, chains
            └── i18n.ts       English and Albanian
```

## Public API

| Endpoint | Returns |
|---|---|
| `GET /api/passports` | All passports with their TAR ids and current versions |
| `GET /api/passports/{passportId}` | One passport, with everything needed to verify it independently |
| `GET /badge/{passportId}` | SVG badge for listings, linking to the public passport |

## Security model and limits

- **What is proven:** each displayed version is byte-for-byte the version anchored on-chain, and evidence files match their anchored fingerprints.
- **What is not proven:** that a self-declared claim is true. Independent assessments are marked separately, and the buyer checklist highlights missing tests, evidence and gaps in the history.
- **Personal data stays off-chain.** Buyer contact details for test requests are kept only in the database.
- **Demo sign-in.** Organisations are switched with **Acting as** for the demonstration. A production deployment would add real authentication and per-organisation signing keys.
- **Secrets.** Wallet keys are read from git-ignored `.env` files and are never committed.
