"use client";
// Lets a seller send the passport to a buyer: the phone's share sheet where available,
// otherwise copies the link (also on plain-HTTP pages, where navigator.clipboard is missing).
import { useState } from "react";

function copyText(text: string): boolean {
  const el = document.createElement("textarea");
  el.value = text;
  el.setAttribute("readonly", "");
  el.style.position = "fixed";
  el.style.opacity = "0";
  document.body.appendChild(el);
  el.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {}
  el.remove();
  return ok;
}

export function CopyButton({ text, label = "Copy", className = "" }: { text: string; label?: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    const ok = navigator.clipboard ? await navigator.clipboard.writeText(text).then(() => true, () => copyText(text)) : copyText(text);
    if (!ok) return window.prompt(label, text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  return (
    <button type="button" onClick={copy} className={className}>
      {copied ? "✓ Copied" : label}
    </button>
  );
}

export function ShareButton({ url, title, label, copiedLabel, className = "" }: { url: string; title: string; label: string; copiedLabel: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // user closed the share sheet
      }
    }
    const ok = navigator.clipboard ? await navigator.clipboard.writeText(url).then(() => true, () => copyText(url)) : copyText(url);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      window.prompt(title, url);
    }
  }

  return (
    <button type="button" onClick={share} className={className}>
      {copied ? `✓ ${copiedLabel}` : label}
    </button>
  );
}
