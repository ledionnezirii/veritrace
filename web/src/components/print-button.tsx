"use client";

export function PrintButton({ label = "Print label" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white hover:bg-ink-2">
      {label}
    </button>
  );
}
