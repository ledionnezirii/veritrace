"use client";

// Browser-side verification: the page recomputes SHA-256(JCS(payload)) itself and
// compares it with the checksum held by the TAR's smart contract on-chain.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPublicClient, http, sha256 } from "viem";
import { LOCALE, t, type Lang } from "@/lib/i18n";
import {
  CHAIN_NAMES,
  EXPLORERS,
  parseTarId,
  payloadChecksum,
  sameHash,
  shortHash,
  tarAbi,
} from "@/lib/chain";

type Check = { label: string; detail: string; ok: boolean | null };

function rpcUrl() {
  return (
    process.env.NEXT_PUBLIC_CHAIN_RPC_URL || `${window.location.origin}/api/rpc`
  );
}

function client() {
  return createPublicClient({ transport: http(rpcUrl()) });
}

async function readOnchain(tarId: string, version: number) {
  const { address } = parseTarId(tarId);
  const c = client();
  const total = Number(
    await c.readContract({
      address,
      abi: tarAbi,
      functionName: "totalVersions",
    }),
  );
  const checksum =
    version >= 1 && version <= total
      ? await c.readContract({
          address,
          abi: tarAbi,
          functionName: "getChecksum",
          args: [BigInt(version - 1)],
        })
      : null;
  return { total, checksum };
}

async function readRegistry(
  tarId: string,
  version: number,
): Promise<{ data: unknown; checksum: string }> {
  const res = await fetch(`/api/registry/version/${tarId}:${version}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Registry returned HTTP ${res.status}`);
  return res.json();
}

async function verifyVersion(
  tarId: string,
  version: number,
  displayed: unknown,
  lang: Lang,
): Promise<{ checks: Check[]; onchain: string | null }> {
  const [chain, reg] = await Promise.all([
    readOnchain(tarId, version),
    readRegistry(tarId, version),
  ]);
  const regHash = payloadChecksum(reg.data);
  const pageHash = payloadChecksum(displayed);
  return {
    onchain: chain.checksum,
    checks: [
      {
        label: t(lang, "Version {v} is anchored on-chain", { v: version }),
        detail: chain.total === 1 ? t(lang, "Contract holds 1 version") : t(lang, "Contract holds {n} versions", { n: chain.total }),
        ok: chain.total === version && !!chain.checksum,
      },
      {
        label: t(lang, "Registry record matches the on-chain fingerprint"),
        detail: `SHA-256(JCS(record)) = ${shortHash(regHash)}`,
        ok: sameHash(regHash, chain.checksum),
      },
      {
        label: t(
          lang,
          "Data shown on this page matches the on-chain fingerprint",
        ),
        detail: `SHA-256(JCS(page data)) = ${shortHash(pageHash)}`,
        ok: sameHash(pageHash, chain.checksum),
      },
    ],
  };
}

export function VerifyPanel({
  tarId,
  version,
  displayed,
  compact = false,
  lang = "en",
}: {
  tarId: string;
  version: number;
  displayed: unknown;
  compact?: boolean;
  lang?: Lang;
}) {
  const [checks, setChecks] = useState<Check[] | null>(null);
  const [onchain, setOnchain] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(true); // verification starts on mount
  const { chainId, address } = parseTarId(tarId);

  const start = useCallback(
    () =>
      verifyVersion(tarId, version, displayed, lang).then(
        (r) => {
          setChecks(r.checks);
          setOnchain(r.onchain);
          setError(null);
          setRunning(false);
        },
        (e: Error) => {
          setChecks(null);
          setError(e.message);
          setRunning(false);
        },
      ),
    [tarId, version, displayed, lang],
  );

  useEffect(() => {
    start();
  }, [start]);

  function rerun() {
    setRunning(true);
    start();
  }

  const allOk = checks?.every((c) => c.ok);
  const tone = error || (checks && !allOk) ? "bad" : allOk ? "ok" : "idle";

  return (
    <div
      className={`rounded-xl border p-5 ${
        tone === "ok"
          ? "border-ok/30 bg-ok-soft"
          : tone === "bad"
            ? "border-bad/30 bg-bad-soft"
            : "border-line bg-card"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-lg font-bold text-white ${
              tone === "ok" ? "bg-ok" : tone === "bad" ? "bg-bad" : "bg-muted"
            }`}
          >
            {running ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            ) : tone === "ok" ? (
              "✓"
            ) : tone === "bad" ? (
              "!"
            ) : (
              "…"
            )}
          </span>
          <div>
            <div
              className={`font-semibold ${tone === "ok" ? "text-ok" : tone === "bad" ? "text-bad" : ""}`}
            >
              {t(
                lang,
                running && !checks
                  ? "Verifying on-chain…"
                  : tone === "ok"
                    ? "Verified: record unchanged since anchoring"
                    : tone === "bad"
                      ? "Integrity check failed"
                      : "Not verified yet",
              )}
            </div>
            <div className="text-xs text-ink-2">
              {t(lang, CHAIN_NAMES[chainId] ?? `Chain ${chainId}`)} ·{" "}
              <span className="whitespace-nowrap">
                {t(lang, "version")} {version}
              </span>
            </div>
          </div>
        </div>
        <button
          onClick={rerun}
          disabled={running}
          aria-label={t(lang, "Re-verify")}
          title={t(lang, "Re-verify")}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line-2 bg-white text-ink-2 hover:text-ink disabled:opacity-50"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={running ? "animate-spin" : ""}
            aria-hidden
          >
            <path d="M20 12a8 8 0 1 1-2.3-5.7L20 8.5" />
            <path d="M20 3.5v5h-5" />
          </svg>
        </button>
      </div>

      {error && (
        <p className="mt-3 text-sm text-bad">
          {t(lang, "Could not complete verification:")} {error}
        </p>
      )}

      {checks && (
        <ul className="mt-4 space-y-2">
          {checks.map((c) => (
            <li key={c.label} className="flex gap-2.5 text-sm">
              <span
                className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold text-white ${c.ok ? "bg-ok" : "bg-bad"}`}
              >
                {c.ok ? "✓" : "✗"}
              </span>
              <span className="font-medium">{c.label}</span>
            </li>
          ))}
        </ul>
      )}

      {!compact && (
        <details className="group mt-4 border-t border-black/5 pt-3 text-xs [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-1.5 font-semibold text-ink-2 hover:text-ink">
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-transform group-open:rotate-90"
              aria-hidden
            >
              <path d="M9 6l6 6-6 6" />
            </svg>
            {t(lang, "Show the technical proof")}
          </summary>
          <dl className="mt-3 grid gap-2">
            {checks?.map((c) => (
              <div key={c.label}>
                <dt className="label">{c.label}</dt>
                <dd className="hash">{c.detail}</dd>
              </div>
            ))}
            <div>
              <dt className="label">
                {t(lang, "On-chain checksum")} (getChecksum({version - 1}))
              </dt>
              <dd className="hash">{onchain ?? "…"}</dd>
            </div>
            <div>
              <dt className="label">{t(lang, "TAR contract")}</dt>
              <dd className="hash">
                {EXPLORERS[chainId] ? (
                  <a
                    className="underline"
                    href={`${EXPLORERS[chainId]}/address/${address}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {address}
                  </a>
                ) : (
                  address
                )}
              </dd>
            </div>
          </dl>
        </details>
      )}
      <p className="mt-3 text-[0.7rem] leading-relaxed text-ink-2/80">
        {t(
          lang,
          "Integrity, not truth: a match proves the record has not been altered since it was anchored. Whether each claim is accurate depends on who submitted it and the evidence attached.",
        )}
      </p>
    </div>
  );
}

type VersionRow = {
  version: number;
  summary: string;
  orgName: string;
  createdAt: string;
  checksum: string;
};

export function VersionHistory({
  tarId,
  rows,
  lang = "en",
}: {
  tarId: string;
  rows: VersionRow[];
  lang?: Lang;
}) {
  const [state, setState] = useState<
    Record<number, { ok: boolean; json?: string } | "loading">
  >({});
  const [open, setOpen] = useState<number | null>(null);

  async function verify(v: number) {
    setState((s) => ({ ...s, [v]: "loading" }));
    try {
      const [chain, reg] = await Promise.all([
        readOnchain(tarId, v),
        readRegistry(tarId, v),
      ]);
      setState((s) => ({
        ...s,
        [v]: {
          ok: sameHash(payloadChecksum(reg.data), chain.checksum),
          json: JSON.stringify(reg.data, null, 2),
        },
      }));
    } catch {
      setState((s) => ({ ...s, [v]: { ok: false } }));
    }
  }

  return (
    <ol className="divide-y divide-line">
      {rows.map((r) => {
        const st = state[r.version];
        return (
          <li key={r.version} className="px-5 py-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-xs font-bold text-brand">
                v{r.version}
              </span>
              <span className="text-sm font-medium">{t(lang, r.summary)}</span>
              <span className="text-xs text-muted" suppressHydrationWarning>
                {r.orgName} ·{" "}
                {new Date(r.createdAt).toLocaleString(LOCALE[lang], {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </span>
              <span className="ml-auto flex items-center gap-2">
                {st && st !== "loading" && (
                  <span
                    className={`text-xs font-semibold ${st.ok ? "text-ok" : "text-bad"}`}
                  >
                    {t(lang, st.ok ? "✓ matches chain" : "✗ mismatch")}
                  </span>
                )}
                <button
                  onClick={() =>
                    st && st !== "loading"
                      ? setOpen(open === r.version ? null : r.version)
                      : verify(r.version)
                  }
                  className="btn btn-secondary btn-sm"
                >
                  {st === "loading"
                    ? "…"
                    : t(
                        lang,
                        st
                          ? open === r.version
                            ? "Hide record"
                            : "View record"
                          : "Verify",
                      )}
                </button>
              </span>
            </div>
            <div className="hash mt-1 text-muted">
              {r.checksum.toLowerCase()}
            </div>
            {open === r.version && st && st !== "loading" && st.json && (
              <pre className="mt-2 max-h-80 overflow-auto rounded-lg bg-ink p-3 text-[0.7rem] leading-relaxed text-white/90">
                {st.json}
              </pre>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function EvidenceCheck({
  expected,
  filename,
  lang = "en",
}: {
  expected: string;
  filename: string;
  lang?: Lang;
}) {
  const [result, setResult] = useState<{
    ok: boolean;
    hash: string;
    name: string;
  } | null>(null);
  const [drag, setDrag] = useState(false);

  async function check(file: File) {
    const hash = sha256(new Uint8Array(await file.arrayBuffer()));
    setResult({ ok: sameHash(hash, expected), hash, name: file.name });
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        const f = e.dataTransfer.files[0];
        if (f) check(f);
      }}
      className={`mt-2 rounded-lg border border-dashed p-2.5 text-xs transition ${drag ? "border-brand bg-brand-soft" : "border-line-2"}`}
    >
      <label className="flex cursor-pointer flex-wrap items-center gap-2">
        <span className="font-semibold text-brand">
          {t(lang, "Check a copy of “{f}”", { f: filename })}
        </span>
        <span className="text-muted">
          {t(
            lang,
            "drop the file here or tap to choose; it is hashed on your device, not uploaded",
          )}
        </span>
        <input
          type="file"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && check(e.target.files[0])}
        />
      </label>
      {result && (
        <div
          className={`mt-2 font-medium ${result.ok ? "text-ok" : "text-bad"}`}
        >
          {t(
            lang,
            result.ok
              ? "✓ Identical to the anchored evidence"
              : "✗ Different file: fingerprint does not match the anchored evidence",
          )}
          <span className="hash block font-normal text-ink-2">
            {result.hash}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Round seal for the certificate. It runs the same three checks as VerifyPanel when the page
 * opens, so a printed or saved copy shows the result of the check made at that moment.
 * Only a passing check turns on the holographic foil: unlike a printed hologram, it cannot be
 * copied, because it is earned again from the blockchain every time the page opens.
 */
export function LiveSeal({
  tarId,
  version,
  displayed,
  lang = "en",
}: {
  tarId: string;
  version: number;
  displayed: unknown;
  lang?: Lang;
}) {
  const [state, setState] = useState<{ ok: boolean | null; at: string | null }>(
    { ok: null, at: null },
  );
  const seal = useRef<HTMLButtonElement>(null);
  const { chainId } = parseTarId(tarId);

  useEffect(() => {
    verifyVersion(tarId, version, displayed, lang).then(
      (r) =>
        setState({
          ok: r.checks.every((c) => c.ok),
          at: new Date().toISOString(),
        }),
      () => setState({ ok: false, at: new Date().toISOString() }),
    );
  }, [tarId, version, displayed, lang]);

  // Tilt: the glare follows the pointer on a computer and the phone's angle on a phone.
  useEffect(() => {
    const el = seal.current;
    if (!state.ok || !el) return;
    const tilt = (x: number, y: number) => {
      // x, y in -1..1
      const cx = Math.max(-1, Math.min(1, x)),
        cy = Math.max(-1, Math.min(1, y));
      el.style.setProperty("--rx", `${(-cy * 14).toFixed(1)}deg`);
      el.style.setProperty("--ry", `${(cx * 14).toFixed(1)}deg`);
      el.style.setProperty("--hx", `${50 + cx * 35}%`);
      el.style.setProperty("--hy", `${50 + cy * 35}%`);
    };
    const onPointer = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      tilt(
        (e.clientX - (r.left + r.width / 2)) / 300,
        (e.clientY - (r.top + r.height / 2)) / 300,
      );
    };
    const onOrient = (e: DeviceOrientationEvent) =>
      tilt((e.gamma ?? 0) / 30, ((e.beta ?? 45) - 45) / 30);
    window.addEventListener("pointermove", onPointer);
    window.addEventListener("deviceorientation", onOrient);
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrient);
    };
  }, [state.ok]);

  // iPhones only report the phone's angle after the user allows it, so a tap on the seal asks.
  function askMotion() {
    const D = globalThis.DeviceOrientationEvent as unknown as
      { requestPermission?: () => Promise<string> } | undefined;
    D?.requestPermission?.().catch(() => {});
  }

  const tone =
    state.ok === null ? "text-muted" : state.ok ? "text-ok" : "text-bad";
  return (
    <div className="flex items-center gap-4">
      <button
        ref={seal}
        type="button"
        onClick={askMotion}
        aria-label={state.ok ? t(lang, "Verified") : t(lang, "Checking")}
        className={`seal print-exact relative grid h-28 w-28 shrink-0 place-items-center rounded-full ${state.ok ? "holo" : state.ok === false ? "bg-bad" : "bg-line-2"}`}
      >
        <span
          className={`relative z-10 grid h-[5.6rem] w-[5.6rem] place-items-center rounded-full bg-card text-center leading-tight ring-1 ring-black/5 ${tone}`}
        >
          <span>
            <span className="block text-3xl font-bold">
              {state.ok === null ? "…" : state.ok ? "✓" : "✗"}
            </span>
            <span className="block px-1 text-[0.55rem] font-bold uppercase tracking-wider">
              {state.ok === null
                ? t(lang, "Checking")
                : state.ok
                  ? t(lang, "Verified")
                  : t(lang, "Mismatch")}
            </span>
            <span className="block text-[0.5rem] font-semibold uppercase tracking-widest text-muted">
              on-chain
            </span>
          </span>
        </span>
      </button>
      <div className="text-xs text-ink-2">
        <div
          className={`text-sm font-semibold ${state.ok === false ? "text-bad" : "text-ink"}`}
        >
          {state.ok === null
            ? t(lang, "Checking the blockchain…")
            : state.ok
              ? t(lang, "Matches the record anchored on-chain")
              : t(lang, "Does NOT match the anchored record")}
        </div>
        <div>{t(lang, CHAIN_NAMES[chainId] ?? `Chain ${chainId}`)}</div>
        {state.at && (
          <div suppressHydrationWarning>
            {t(lang, "Checked by this device on {d}", {
              d: new Date(state.at).toLocaleString(LOCALE[lang], {
                dateStyle: "medium",
                timeStyle: "short",
              }),
            })}
          </div>
        )}
        {state.ok && (
          <div className="no-print mt-1 text-muted">
            {t(
              lang,
              "The hologram appears only when the blockchain check passes. Tilt your phone to see it move.",
            )}
          </div>
        )}
      </div>
    </div>
  );
}
