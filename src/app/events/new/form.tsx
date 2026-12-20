// Client form for creating an event, validated as you type and again on the server.
"use client";

import { useActionState } from "react";
import { createEventAction, type FormState } from "@/app/actions";
import { Field } from "@/components/ui";
import { useValidation } from "@/components/use-validation";
import { parseEventForm, type EventKeys } from "@/lib/validate";

export function CreateEventForm() {
  const [state, action, pending] = useActionState(createEventAction, {} as FormState<EventKeys>);
  const { error, formProps } = useValidation((f) => parseEventForm(f), state.errors);
  return (
    <form action={action} {...formProps} className="mt-8 space-y-5">
      <Field
        label="Event name"
        name="title"
        placeholder="Design Crit Night"
        defaultValue={state.values?.title}
        error={error("title")}
        maxLength={120}
        required
        autoFocus
      />
      <Field
        label="Date and time"
        name="startsAt"
        type="datetime-local"
        defaultValue={state.values?.startsAt}
        error={error("startsAt")}
        required
      />
      <Field
        label="Capacity"
        name="capacity"
        type="number"
        inputMode="numeric"
        min={1}
        max={10000}
        step={1}
        placeholder="20"
        defaultValue={state.values?.capacity}
        error={error("capacity")}
        required
      />
      <button
        disabled={pending}
        className="w-full rounded-lg bg-ink py-3 font-medium text-on-ink transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Creating…" : "Create event"}
      </button>
    </form>
  );
}
