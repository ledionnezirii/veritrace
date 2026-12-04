"use client";
// Public "ask for an independent test" form. A buyer needs no account; contact details stay off-chain.
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { requestTest, type ActionState } from "@/app/actions";
import { t, type Lang } from "@/lib/i18n";

function Send({ lang }: { lang: Lang }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="w-full rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-white hover:bg-ink-2 disabled:opacity-60 sm:w-auto">
      {pending ? t(lang, "Sending…") : t(lang, "Send request")}
    </button>
  );
}

export function RequestTestForm({ passportId, labs, lang }: { passportId: string; labs: { id: string; name: string; country: string }[]; lang: Lang }) {
  const [state, action] = useActionState<ActionState, FormData>(requestTest, undefined);
  const L = (s: string) => t(lang, s);
  if (state?.ok) return <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm font-medium text-ok">✓ {state.ok}</p>;

  return (
    <form action={action} className="grid gap-3">
      <input type="hidden" name="passport_id" value={passportId} />
      <input type="hidden" name="lang" value={lang} />
      <label className="block">
        <span className="label">{L("Independent lab")}</span>
        <select name="lab" required className="input mt-1">
          {labs.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name} ({L(l.country)})
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="label">{L("Your name")}</span>
          <input name="name" required maxLength={80} autoComplete="name" className="input mt-1" />
        </label>
        <label className="block">
          <span className="label">{L("Email or phone")}</span>
          <input name="contact" required maxLength={120} autoComplete="email" className="input mt-1" />
        </label>
      </div>
      <label className="block">
        <span className="label">{L("Note for the lab (optional)")}</span>
        <textarea name="note" rows={2} maxLength={500} className="input mt-1" placeholder={L("e.g. I want to buy the car this week")} />
      </label>
      {state?.error && <p className="rounded-lg bg-bad-soft px-3 py-2 text-sm text-bad">{state.error}</p>}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
        <Send lang={lang} />
        <p className="text-xs text-muted">{L("Your details go only to the lab and the battery's current operator. They are never written to the blockchain.")}</p>
      </div>
    </form>
  );
}
