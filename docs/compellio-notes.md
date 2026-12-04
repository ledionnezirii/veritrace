# Compellio Registry API: verified notes

These were tested against `ghcr.io/compellio/dcap-web:latest` on a local Anvil chain (31337) on 2026-12-04. The source reading is from `compellio/DCAP.Web` (master).

## Running
- `docker compose up -d` from the repo root
- Registry API at `http://localhost:6060/api/v1/TAR`, Swagger at `http://localhost:6060/swagger`
- Chain RPC at `http://localhost:8545`
- Postgres at `localhost:5440`

## Endpoints we use
| Purpose | Call |
|---|---|
| Register (v1) | `POST /api/v1/TAR`, raw JSON body → 201 `{id, receipt, data, checksum, version, _sdHashes}` |
| Latest version | `GET /api/v1/TAR/{tarId}` |
| Update (new version) | `PUT /api/v1/TAR/{tarId}` → 201, `version` = n+1 |
| Specific version | `GET /api/v1/TAR/version/{tarId}:{n}` (n starts at 1) |
| Raw stored body | `GET /api/v1/TAR/version/raw/{tarId}:{n}` |
| Search | `POST /api/v1/TAR/find` `{ "any": "substring" }`: substring match on body values, OR semantics |

The API has no "list all" or "history" endpoint, so our Postgres keeps the index of TAR ids and versions.

## Checksum: how it really works
- The Registry hashes **the exact bytes of the request body** (`SHA-256(UTF-8(JsonElement.ToString()))`). It does **not** canonicalise.
- **Rule for our app: always send JCS-canonicalised JSON (RFC 8785).** Then `SHA-256(JCS(payload))` equals the Registry checksum equals the on-chain checksum, exactly as the Getting Started guide states. We verified this with the smoke test.
- The API returns `0x` + UPPERCASE hex. The contract returns lowercase `bytes32`. Compare case-insensitively.

## On-chain contract (one per TAR, address = last part of the TAR id)
- `totalVersions() → uint256`
- `getChecksum(uint256 version) → bytes32`
- `hasChecksum(bytes32) → bool`, `getVersion(bytes32) → uint256`
- **The on-chain index is 0-based.** API version `n` maps to `getChecksum(n - 1)`.

Verified example:
```
API v1 checksum 0x86E6...4F6D == getChecksum(0) == sha256(body)
API v2 checksum 0xBBE6...AC39 == getChecksum(1)
totalVersions() == 2
```

## Gotchas
- **Register one TAR at a time.** The app serialises all POST and PUT calls through a single queue.
- `PUT` updates the off-chain index **even if the on-chain push fails** (the error is swallowed). Our verifier therefore checks `totalVersions()` against the API version, which catches this case.
- The Registry signs everything with **one** wallet (the platform's), so on-chain data proves integrity, not which organisation submitted it. Organisation identity is handled at app level.
- The default private key is the public Anvil key. Use it on the local chain only.
