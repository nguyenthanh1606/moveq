// Server actions behind the create-event, sign-up and cancel forms.
"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { cancel, createEvent, signUp } from "@/lib/seats";
import { parseEventForm, parseSignupForm, type FieldErrors } from "@/lib/validate";

export type FormState<K extends string> = {
  errors?: FieldErrors<K>;
  message?: string;
  values?: Partial<Record<K, string>>;
};

const echo = <K extends string>(form: FormData, keys: K[]) =>
  Object.fromEntries(keys.map((k) => [k, String(form.get(k) ?? "")])) as Record<K, string>;

export async function createEventAction(
  _prev: FormState<"title" | "startsAt" | "capacity">,
  form: FormData,
): Promise<FormState<"title" | "startsAt" | "capacity">> {
  const parsed = parseEventForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values: echo(form, ["title", "startsAt", "capacity"]) };
  const id = createEvent(getDb(), parsed.value);
  redirect(`/events/${id}`);
}

const SIGNUP_ERRORS = {
  not_found: "This event no longer exists.",
  closed: "Registration is closed — this event has already started.",
  duplicate: "This email is already registered for this event. Use the link you got when you signed up to manage it.",
} as const;

export async function signUpAction(
  eventId: string,
  _prev: FormState<"name" | "email">,
  form: FormData,
): Promise<FormState<"name" | "email">> {
  const values = echo(form, ["name", "email"]);
  const parsed = parseSignupForm(form);
  if (!parsed.ok) return { errors: parsed.errors, values };
  const res = signUp(getDb(), eventId, parsed.value);
  if (!res.ok) return { message: SIGNUP_ERRORS[res.error], values };
  redirect(`/t/${res.token}?new=1`);
}

export async function cancelAction(token: string): Promise<void> {
  cancel(getDb(), token);
  redirect(`/t/${token}`);
}
