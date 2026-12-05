// Server-side client for the Compellio Registry API (DCAP.Web).
// See docs/compellio-notes.md for the verified behaviour this relies on.
import { createPublicClient, http } from "viem";
import { jcs, parseTarId, sameHash, sha256Text, tarAbi } from "./chain";

export const REGISTRY_URL = (process.env.REGISTRY_URL ?? "http://localhost:6060/api/v1/TAR").replace(/\/$/, "");
export const CHAIN_RPC_URL = process.env.CHAIN_RPC_URL ?? "http://localhost:8545";

export type TarRecord = {
  id: string;
  receipt: string;
  data: unknown;
  checksum: string;
  version: number;
};

export type WriteResult = TarRecord & { body: string };

export class RegistryError extends Error {
  /** True when the Registry could not reach the chain: nothing was written, so a new registration may be retried. */
  retryable = false;
}

// The Registry does not support parallel registrations: every write goes through one queue.
const g = globalThis as unknown as { __vtTarQueue?: Promise<unknown> };
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const prev = g.__vtTarQueue ?? Promise.resolve();
  const next = prev.then(job, job);
  g.__vtTarQueue = next.catch(() => undefined);
  return next;
}

const chain = createPublicClient({ transport: http(CHAIN_RPC_URL) });

async function send(method: "POST" | "PUT", url: string, payload: unknown): Promise<WriteResult> {
  // Send canonical bytes: the Registry hashes the raw body, so this makes
  // checksum == SHA-256(JCS(payload)), which anyone can recompute.
  const body = jcs(payload);
  let res: Response;
  try {
    res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body, cache: "no-store" });
  } catch (e) {
    throw new RegistryError(`Compellio Registry unreachable at ${REGISTRY_URL}. Is docker compose up? (${(e as Error).message})`);
  }
  if (res.status !== 201) {
    const detail = await res.text().catch(() => "");
    // Keep the full server trace in the log; show people one readable line.
    console.error(`Registry ${method} ${url} failed: HTTP ${res.status}\n${detail}`);
    const first = detail.split(/\r?\n/)[0].replace(/^System\.\w+(\.\w+)*:\s*/, "").slice(0, 200);
    const busy = /deployment failed|enough funds|timeout|timed out/i.test(detail);
    const err = new RegistryError(
      busy
        ? "The Compellio Registry could not write to the blockchain just now (the network may be busy). Nothing was saved. Please try again in a moment."
        : `The Compellio Registry refused the request (HTTP ${res.status}${first ? `: ${first}` : ""}). Nothing was saved.`,
    );
    err.retryable = busy;
    throw err;
  }
  const tar = (await res.json()) as TarRecord;
  if (!sameHash(tar.checksum, sha256Text(body))) {
    throw new RegistryError(`Checksum mismatch: Registry returned ${tar.checksum}, expected ${sha256Text(body)}`);
  }
  await confirmOnchain(tar);
  return { ...tar, body };
}

/**
 * The Registry swallows on-chain push errors on PUT, so confirm the version actually landed.
 * On a public testnet the transaction may need a few seconds, so poll before giving up.
 */
async function confirmOnchain(tar: TarRecord, timeoutMs = Number(process.env.CHAIN_CONFIRM_TIMEOUT_MS ?? 60_000)) {
  const { address } = parseTarId(tar.id);
  const deadline = Date.now() + timeoutMs;
  let last = "no response";
  while (true) {
    try {
      const total = Number(await chain.readContract({ address, abi: tarAbi, functionName: "totalVersions" }));
      if (total >= tar.version) {
        const onchain = await chain.readContract({ address, abi: tarAbi, functionName: "getChecksum", args: [BigInt(tar.version - 1)] });
        if (sameHash(onchain, tar.checksum)) return;
        throw new RegistryError(`On-chain checksum ${onchain} differs from Registry checksum ${tar.checksum} for version ${tar.version}.`);
      }
      last = `contract has ${total} versions`;
    } catch (e) {
      if (e instanceof RegistryError) throw e;
      last = (e as Error).message.split("\n")[0]; // contract not readable yet
    }
    if (Date.now() > deadline) throw new RegistryError(`Version ${tar.version} was not anchored on-chain in time (${last}).`);
    await new Promise((r) => setTimeout(r, 1500));
  }
}

export function registerTar(payload: unknown): Promise<WriteResult> {
  // A failed contract deployment leaves no TAR behind, so a new registration can safely be
  // retried after a short pause. Updates (PUT) are never retried: a late transaction could
  // otherwise add the same version twice.
  return enqueue(async () => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await send("POST", REGISTRY_URL, payload);
      } catch (e) {
        if (!(e instanceof RegistryError) || !e.retryable || attempt >= 3) throw e;
        console.warn(`Registry POST: contract deployment failed, retrying (${attempt}/2)`);
        await new Promise((r) => setTimeout(r, attempt * 6000));
      }
    }
  });
}

export function updateTar(tarId: string, payload: unknown): Promise<WriteResult> {
  return enqueue(() => send("PUT", `${REGISTRY_URL}/${tarId}`, payload));
}

export async function getTarVersion(tarId: string, version: number): Promise<TarRecord | null> {
  const res = await fetch(`${REGISTRY_URL}/version/${tarId}:${version}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new RegistryError(`Registry GET failed: HTTP ${res.status}`);
  return (await res.json()) as TarRecord;
}

/** Checksum the TAR contract holds for an API version (1-based), read from the chain. */
export async function onchainChecksum(tarId: string, version: number): Promise<string> {
  const { address } = parseTarId(tarId);
  return chain.readContract({ address, abi: tarAbi, functionName: "getChecksum", args: [BigInt(version - 1)] });
}
