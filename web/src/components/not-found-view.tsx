import Link from "next/link";

/** Friendly "not found" for a mistyped ID or an old QR code: says what happened and where to go next. */
export function NotFoundView({ inConsole = false }: { inConsole?: boolean }) {
  return (
    <div className="mx-auto max-w-lg py-10 text-center">
      <span
        className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand-soft text-brand"
        aria-hidden
      >
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-3.5-3.5M8.5 11h5" />
        </svg>
      </span>
      <h1 className="mt-5 text-2xl font-bold tracking-tight">
        We could not find this passport
      </h1>
      <p className="mt-2 text-sm text-ink-2">
        The link or passport ID may be mistyped, or the passport is not
        registered with VERITRACE.
      </p>
      <p lang="sq" className="mt-1 text-sm text-ink-2">
        Kjo pasaportë nuk u gjet. Kontrolloni ID-në ose lidhjen.
      </p>
      <p className="mt-2 text-sm text-muted">
        You can still check any passport ID or TAR ID directly against the
        Compellio Registry.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/verify" className="btn btn-primary">
          Verify a passport
        </Link>
        {inConsole && (
          <Link href="/" className="btn btn-secondary">
            Back to the dashboard
          </Link>
        )}
      </div>
    </div>
  );
}
