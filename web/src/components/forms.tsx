"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import {
  addEvent,
  createSecondLife,
  demoRestore,
  demoTamper,
  registerBattery,
  switchOrg,
  type ActionState,
} from "@/app/actions";
import {
  CHEMISTRIES,
  EVENTS,
  ROLE_LABELS,
  type EventType,
  type Org,
} from "@/lib/passport";

export function SubmitButton({
  children,
  pendingText = "Anchoring on-chain…",
}: {
  children: React.ReactNode;
  pendingText?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="btn btn-primary disabled:opacity-60"
    >
      {pending && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
      )}
      {pending ? pendingText : children}
    </button>
  );
}

function Msg({ state }: { state: ActionState }) {
  if (state?.error)
    return (
      <p className="rounded-xl bg-bad-soft px-3.5 py-2.5 text-sm text-bad">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p className="rounded-xl bg-ok-soft px-3.5 py-2.5 text-sm text-ok">
        ✓ {state.ok}
      </p>
    );
  return null;
}

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <div className="mt-1">{children}</div>
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const today = () => new Date().toISOString().slice(0, 10);

function EvidenceInput({ required }: { required?: boolean }) {
  return (
    <Field
      label={
        required
          ? "Evidence document (required)"
          : "Evidence document (optional)"
      }
      hint="The file stays off-chain. Its SHA-256 fingerprint is written into the anchored record."
    >
      <input
        type="file"
        name="evidence"
        required={required}
        className="input file:mr-3 file:rounded-md file:border-0 file:bg-brand-soft file:px-3 file:py-1 file:text-brand"
      />
    </Field>
  );
}

// ---------------------------------------------------------------------------

export function OrgSwitcher({ orgs, current }: { orgs: Org[]; current: Org }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} action={switchOrg} className="flex items-center gap-2">
      <span className="hidden text-xs text-muted sm:inline">Acting as</span>
      <select
        key={current.id} // remount after the server switches organisation, so the shown value follows the cookie
        name="org"
        defaultValue={current.id}
        onChange={() => ref.current?.requestSubmit()}
        className="max-w-[11rem] rounded-xl border border-line-2 bg-white px-3 py-2 text-sm font-medium text-ink hover:border-brand/50 sm:max-w-[21rem]"
      >
        {orgs.map((o) => (
          <option key={o.id} value={o.id} className="text-ink">
            {o.name} ({ROLE_LABELS[o.role]})
          </option>
        ))}
      </select>
    </form>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState(registerBattery, undefined);
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <Field label="Model">
        <input
          name="model"
          required
          defaultValue="DC-75 NMC Traction Pack"
          className="input"
        />
      </Field>
      <Field label="Chemistry">
        <select name="chemistry" defaultValue="NMC" className="input">
          {CHEMISTRIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <Field label="Nominal capacity (kWh)">
        <input
          name="nominal_capacity_kwh"
          type="number"
          step="0.1"
          required
          defaultValue="75"
          className="input"
        />
      </Field>
      <Field label="Nominal voltage (V)">
        <input
          name="nominal_voltage_v"
          type="number"
          step="1"
          required
          defaultValue="400"
          className="input"
        />
      </Field>
      <Field label="Mass (kg)">
        <input
          name="mass_kg"
          type="number"
          step="1"
          required
          defaultValue="480"
          className="input"
        />
      </Field>
      <Field label="Production date">
        <input
          name="production_date"
          type="date"
          required
          defaultValue="2021-03-15"
          max={today()}
          className="input"
        />
      </Field>
      <Field label="Production country">
        <input
          name="production_country"
          defaultValue="Germany"
          className="input"
        />
      </Field>
      <fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:col-span-2 sm:grid-cols-3">
        <legend className="label px-1">
          EU Battery Passport attributes (declared)
        </legend>
        <Field label="Min voltage (V)">
          <input
            name="voltage_min_v"
            type="number"
            step="1"
            defaultValue="300"
            className="input"
          />
        </Field>
        <Field label="Max voltage (V)">
          <input
            name="voltage_max_v"
            type="number"
            step="1"
            defaultValue="460"
            className="input"
          />
        </Field>
        <Field label="Expected lifetime (cycles)">
          <input
            name="expected_lifetime_cycles"
            type="number"
            step="1"
            defaultValue="2000"
            className="input"
          />
        </Field>
        <Field label="Carbon footprint (kg CO₂e / kWh)">
          <input
            name="carbon_footprint_kg_co2e_per_kwh"
            type="number"
            step="0.1"
            defaultValue="72"
            className="input"
          />
        </Field>
        <Field label="Recycled cobalt %">
          <input
            name="recycled_cobalt"
            type="number"
            step="0.1"
            defaultValue="12"
            className="input"
          />
        </Field>
        <Field label="Recycled lithium %">
          <input
            name="recycled_lithium"
            type="number"
            step="0.1"
            defaultValue="4"
            className="input"
          />
        </Field>
        <Field label="Recycled nickel %">
          <input
            name="recycled_nickel"
            type="number"
            step="0.1"
            defaultValue="6"
            className="input"
          />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Critical raw materials (comma separated)">
            <input
              name="critical_raw_materials"
              defaultValue="Cobalt, Lithium, Nickel, Natural graphite"
              className="input"
            />
          </Field>
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <EvidenceInput />
      </div>
      <div className="sm:col-span-2">
        <Field label="Note (optional)">
          <textarea
            name="description"
            rows={2}
            className="input"
            placeholder="e.g. Passed end-of-line test, cell lot L-2021-03-A"
          />
        </Field>
      </div>
      <div className="flex flex-col gap-3 sm:col-span-2">
        <Msg state={state} />
        <SubmitButton>Register battery & issue passport</SubmitButton>
      </div>
    </form>
  );
}

export function EventForm({
  batteryId,
  types,
  orgs,
  currentOperatorId,
}: {
  batteryId: string;
  types: EventType[];
  orgs: Org[];
  currentOperatorId: string;
}) {
  const [state, action] = useActionState(addEvent, undefined);
  const [chosen, setType] = useState<EventType>(types[0]);
  // After a status change the previous choice may no longer be allowed.
  const type = types.includes(chosen) ? chosen : types[0];
  const def = EVENTS[type];
  const fields = def?.fields ?? [];
  if (!types.length) return null;
  return (
    <form action={action} key={state?.ok} className="grid gap-4">
      <input type="hidden" name="battery_id" value={batteryId} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-1">
        <Field label="Event">
          <select
            name="event_type"
            value={type}
            onChange={(e) => setType(e.target.value as EventType)}
            className="input"
          >
            {types.map((t) => (
              <option key={t} value={t}>
                Stage {EVENTS[t].stage}: {EVENTS[t].label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date of event">
          <input
            name="occurred_at"
            type="date"
            required
            defaultValue={today()}
            max={today()}
            className="input"
          />
        </Field>
      </div>

      {fields.includes("assessment") && (
        <div className="grid gap-4 rounded-xl border border-ok/20 bg-ok-soft/50 p-4 sm:grid-cols-2">
          <Field label="State of Health (SoH) %">
            <input
              name="soh_percent"
              type="number"
              step="0.1"
              min="0"
              max="100"
              required
              defaultValue="78"
              className="input"
            />
          </Field>
          <Field label="State of Charge (SoC) %">
            <input
              name="soc_percent"
              type="number"
              step="0.1"
              min="0"
              max="100"
              required
              defaultValue="45"
              className="input"
            />
          </Field>
          <Field label="Assessment method">
            <input
              name="method"
              required
              defaultValue="Full capacity test (CC-CV, 0.3C) + DC internal resistance"
              className="input"
            />
          </Field>
          <Field label="Measured usable capacity (kWh)">
            <input
              name="usable_capacity_kwh"
              type="number"
              step="0.1"
              defaultValue="58.5"
              className="input"
            />
          </Field>
        </div>
      )}
      {fields.includes("vehicle") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Vehicle identifier (fictional VIN)">
            <input
              name="vehicle_id"
              required
              defaultValue="DEMO0VIN000000184"
              className="input"
            />
          </Field>
          <Field label="Vehicle model">
            <input
              name="vehicle_model"
              defaultValue="Demo compact EV"
              className="input"
            />
          </Field>
        </div>
      )}
      {fields.includes("transfer") && (
        <Field label="Transfer to">
          <select name="to_org" required className="input" defaultValue="">
            <option value="" disabled>
              Choose receiving organisation
            </option>
            {orgs
              .filter((o) => o.id !== currentOperatorId)
              .map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name} ({ROLE_LABELS[o.role]})
                </option>
              ))}
          </select>
        </Field>
      )}
      {fields.includes("recovery") && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Recovered materials">
            <input
              name="recovered_materials"
              required
              defaultValue="Lithium, nickel, cobalt, manganese, copper, aluminium"
              className="input"
            />
          </Field>
          <Field label="Material recovery rate %">
            <input
              name="recovery_rate_percent"
              type="number"
              step="0.1"
              defaultValue="91"
              className="input"
            />
          </Field>
        </div>
      )}
      {fields.includes("sourcing") && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Material">
            <input
              name="material"
              required
              defaultValue="Cobalt sulphate"
              className="input"
            />
          </Field>
          <Field label="Supplier">
            <input
              name="supplier"
              defaultValue="Demo Refining Ltd"
              className="input"
            />
          </Field>
          <Field label="Origin country">
            <input
              name="origin_country"
              defaultValue="Finland"
              className="input"
            />
          </Field>
        </div>
      )}

      <Field label="Description">
        <textarea
          name="description"
          required
          rows={2}
          className="input"
          placeholder="What happened, in one or two sentences"
        />
      </Field>
      <EvidenceInput required={def?.evidenceRequired} />
      <div className="flex flex-col gap-3">
        <Msg state={state} />
        <SubmitButton>Record event as new TAR version</SubmitButton>
      </div>
    </form>
  );
}

export function SecondLifeForm({ batteryId }: { batteryId: string }) {
  const [state, action] = useActionState(createSecondLife, undefined);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="battery_id" value={batteryId} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New application">
          <input
            name="new_application"
            required
            defaultValue="Stationary energy storage for a solar installation"
            className="input"
          />
        </Field>
        <Field label="Commissioning date">
          <input
            name="occurred_at"
            type="date"
            required
            defaultValue={today()}
            max={today()}
            className="input"
          />
        </Field>
        <Field label="Usable capacity in new application (kWh)">
          <input
            name="usable_capacity_kwh"
            type="number"
            step="0.1"
            defaultValue="58.5"
            className="input"
          />
        </Field>
      </div>
      <Field label="Description">
        <textarea
          name="description"
          rows={2}
          className="input"
          placeholder="e.g. Repacked as a 58 kWh storage unit for a solar installation"
        />
      </Field>
      <EvidenceInput />
      <div className="flex flex-col gap-3">
        <Msg state={state} />
        <SubmitButton pendingText="Registering successor passport…">
          Create linked second-life passport
        </SubmitButton>
      </div>
    </form>
  );
}

export function DemoTools({ batteryId }: { batteryId: string }) {
  const [tamperState, tamper] = useActionState(demoTamper, undefined);
  const [restoreState, restore] = useActionState(demoRestore, undefined);
  const state =
    restoreState?.ok || restoreState?.error ? restoreState : tamperState;
  return (
    <div className="space-y-3">
      <p className="text-sm text-ink-2">
        Edits the copy of this passport in the VERITRACE database directly,
        bypassing the Registry, as an insider or attacker could. Watch the
        verification panel turn red.
      </p>
      <div className="flex flex-wrap gap-2">
        <form action={tamper}>
          <input type="hidden" name="battery_id" value={batteryId} />
          <button className="btn btn-sm border border-bad/40 bg-bad-soft text-bad hover:border-bad">
            Simulate database tampering
          </button>
        </form>
        <form action={restore}>
          <input type="hidden" name="battery_id" value={batteryId} />
          <button className="btn btn-secondary btn-sm">
            Restore from Registry
          </button>
        </form>
      </div>
      <Msg state={state} />
    </div>
  );
}
