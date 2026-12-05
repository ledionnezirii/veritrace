"use client";

export function PrintButton({ label = "Print label" }: { label?: string }) {
  return (
    <button onClick={() => window.print()} className="btn btn-primary btn-sm">
      {label}
    </button>
  );
}
