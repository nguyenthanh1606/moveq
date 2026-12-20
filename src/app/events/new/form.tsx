// Client form for creating an event, showing server-side validation errors inline.
"use client";

import { useActionState } from "react";
import { createEventAction, type FormState } from "@/app/actions";
import { Field } from "@/components/ui";

type Keys = "title" | "startsAt" | "capacity";

export function CreateEventForm() {
  const [state, action, pending] = useActionState(createEventAction, {} as FormState<Keys>);
  return (
    <form action={action} className="mt-8 space-y-5" noValidate>
      <Field
        label="Event name"
        name="title"
        placeholder="Design Crit Night"
        defaultValue={state.values?.title}
        error={state.errors?.title}
        maxLength={120}
        required
        autoFocus
      />
      <Field
        label="Date and time"
        name="startsAt"
        type="datetime-local"
        defaultValue={state.values?.startsAt}
        error={state.errors?.startsAt}
        required
      />
      <Field
        label="Capacity"
        name="capacity"
        type="number"
        inputMode="numeric"
        min={1}
        max={10000}
        placeholder="20"
        defaultValue={state.values?.capacity}
        error={state.errors?.capacity}
        required
      />
      <button
        disabled={pending}
        className="w-full rounded-lg bg-ink py-3 font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create event"}
      </button>
    </form>
  );
}
