// Shared by server and browser: on-chain contract interface and TAR id helpers.
import canonicalize from "canonicalize";
import { sha256, stringToBytes, type Address } from "viem";

/** Read functions of the Compellio TAR contract (one contract per TAR). */
export const tarAbi = [
  {
    type: "function",
    name: "getChecksum",
    stateMutability: "view",
    inputs: [{ name: "version_", type: "uint256" }],
    outputs: [{ name: "", type: "bytes32" }],
  },
  {
    type: "function",
    name: "totalVersions",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

/** urn:tar:eip155.<chainId>:<contractAddress> */
export function parseTarId(tarId: string): { chainId: number; address: Address } {
  const m = /^urn:tar:eip155\.(\d+):(0x[0-9a-fA-F]{40})$/.exec(tarId);
  if (!m) throw new Error(`Not a TAR id: ${tarId}`);
  return { chainId: Number(m[1]), address: m[2] as Address };
}

/** RFC 8785 JSON Canonicalization Scheme. */
export function jcs(value: unknown): string {
  const s = canonicalize(value);
  if (s === undefined) throw new Error("Value cannot be canonicalised");
  return s;
}

/** SHA-256 over the UTF-8 bytes of a string, lowercase 0x-hex. Works without crypto.subtle (plain-HTTP phones). */
export function sha256Text(text: string): `0x${string}` {
  return sha256(stringToBytes(text));
}

/** The checksum the Registry anchors: SHA-256(JCS(payload)). */
export function payloadChecksum(payload: unknown): `0x${string}` {
  return sha256Text(jcs(payload));
}

export function sameHash(a?: string | null, b?: string | null): boolean {
  return !!a && !!b && a.toLowerCase() === b.toLowerCase();
}

export function shortHash(h: string, n = 6): string {
  return h.length <= 2 + n * 2 ? h : `${h.slice(0, 2 + n)}…${h.slice(-n)}`;
}

export const CHAIN_NAMES: Record<number, string> = {
  31337: "Local Anvil test chain",
  127823: "Etherlink Shadownet testnet",
};

export const EXPLORERS: Record<number, string> = {
  127823: "https://shadownet.explorer.etherlink.com",
};
