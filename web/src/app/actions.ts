"use server";

import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, organisations } from "@/db";
import { ORG_COOKIE, currentOrg } from "@/lib/server";
import { addEventFor, createSecondLifeFor, errorMessage, registerBatteryFor, requestTestFor, restoreFromRegistry, simulateTampering } from "@/lib/service";
import { pickLang, t } from "@/lib/i18n";

export type ActionState = { error?: string; ok?: string } | undefined;

export async function switchOrg(formData: FormData) {
  const id = String(formData.get("org") ?? "");
  const [org] = await db.select().from(organisations).where(eq(organisations.id, id));
  if (org) (await cookies()).set(ORG_COOKIE, org.id, { path: "/", sameSite: "lax" });
  revalidatePath("/", "layout");
}

export async function registerBattery(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let id: string;
  try {
    id = await registerBatteryFor(await currentOrg(), fd);
  } catch (e) {
    return { error: errorMessage(e) };
  }
  revalidatePath("/", "layout");
  redirect(`/batteries/${id}`);
}

export async function addEvent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const ok = await addEventFor(await currentOrg(), fd);
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    return { error: errorMessage(e) };
  }
}

export async function createSecondLife(_prev: ActionState, fd: FormData): Promise<ActionState> {
  let id: string;
  try {
    id = await createSecondLifeFor(await currentOrg(), fd);
  } catch (e) {
    return { error: errorMessage(e) };
  }
  revalidatePath("/", "layout");
  redirect(`/batteries/${id}`);
}

export async function demoTamper(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const ok = await simulateTampering(String(fd.get("battery_id") ?? ""));
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    return { error: errorMessage(e) };
  }
}

export async function demoRestore(_prev: ActionState, fd: FormData): Promise<ActionState> {
  try {
    const ok = await restoreFromRegistry(String(fd.get("battery_id") ?? ""));
    revalidatePath("/", "layout");
    return { ok };
  } catch (e) {
    return { error: errorMessage(e) };
  }
}

/** Public: a buyer asks an independent lab to test a battery. Messages follow the page language. */
export async function requestTest(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const lang = pickLang(fd.get("lang"), null);
  try {
    const lab = await requestTestFor(fd);
    revalidatePath("/", "layout");
    return { ok: t(lang, "Request sent to {lab}. They will contact you to arrange the test.", { lab }) };
  } catch (e) {
    return { error: t(lang, errorMessage(e)) };
  }
}
