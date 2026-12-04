// Read-only JSON-RPC relay so a phone on the LAN can query the local test chain.
// On a public testnet the browser talks to the public RPC directly (NEXT_PUBLIC_CHAIN_RPC_URL).
import { CHAIN_RPC_URL } from "@/lib/registry";

const ALLOWED = new Set(["eth_call", "eth_chainId", "eth_blockNumber", "eth_getCode", "net_version"]);

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const calls = Array.isArray(body) ? body : [body];
  if (!body || calls.some((c) => !c || !ALLOWED.has(c.method))) {
    return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32601, message: "Method not allowed" } }, { status: 400 });
  }
  const res = await fetch(CHAIN_RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  return new Response(await res.text(), { status: res.status, headers: { "Content-Type": "application/json" } });
}
