// Read-only relay to the Compellio Registry (GET only), so the browser can fetch
// the record it verifies straight from the Registry, not from our database.
import { REGISTRY_URL } from "@/lib/registry";

export async function GET(_req: Request, ctx: RouteContext<"/api/registry/[...path]">) {
  const { path } = await ctx.params;
  const target = path.map(decodeURIComponent).join("/");
  if (!/^(version\/)?urn:tar:eip155\.\d+:0x[0-9a-fA-F]{40}(:\d+)?$/.test(target)) {
    return Response.json({ error: "Only TAR reads are relayed" }, { status: 400 });
  }
  const res = await fetch(`${REGISTRY_URL}/${target}`, { cache: "no-store" });
  return new Response(await res.text(), {
    status: res.status,
    headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
  });
}
