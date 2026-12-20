// Server actions behind the create-event, sign-up and cancel forms.
"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { remember } from "@/lib/mine";
import { cancel, createEvent, signUp } from "@/lib/seats";
import { parseEventForm, parseSignupForm, type EventKeys, type FieldErrors, type SignupKeys } from "@/lib/validate";

export type FormState<K extends string> = {
  errors?: FieldErrors<K>;
  message?: string;
  values?: Partial<Record<K, string>>;
};

const echo = <K extends string>(form: FormData, keys: K[]) =>
  Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")])) as Record<K, string>;

export async function createEventAction(
  _prev: FormState<EventKeys>,
  form: FormData,
): Promise<FormState<EventKeys>> {
  const parsed = parseEventForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values: echo(form, ["title", "startsAt", "capacity"]) };
  const id = await createEvent(await getDb(), parsed.value);
  await remember("hosted", id);
  redirect(`/events/${id}`);
}

const SIGNUP_ERRORS = {
  not_found: "This event no longer exists.",
  closed: "Registration is closed — this event has already started.",
  duplicate: "This email is already registered for this event. Use the link you got when you signed up to manage it.",
} as const;

export type SignupState = FormState<SignupKeys> & {
  ticket?: { token: string; status: "confirmed" | "waitlisted"; position: number | null };
};

export async function signUpAction(eventId: string, _prev: SignupState, form: FormData): Promise<SignupState> {
  const values = echo(form, ["name", "email", "phone"]);
  const parsed = parseSignupForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const res = await signUp(await getDb(), eventId, parsed.value);
  if (!res.ok) return { message: SIGNUP_ERRORS[res.error], values };
  await remember("tickets", res.token);
  // Setting the cookie also re-renders the event page, so seat counts update behind the success dialog.
  return { ticket: { token: res.token, status: res.status, position: res.position } };
}

export async function cancelAction(token: string): Promise<void> {
  await cancel(await getDb(), token);
}
