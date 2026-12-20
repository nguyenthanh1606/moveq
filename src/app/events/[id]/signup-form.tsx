// Client sign-up form inside the registration card.
"use client";

import { useActionState } from "react";
import { signUpAction, type FormState } from "@/app/actions";
import { Field } from "@/components/ui";

export function SignUpForm({ eventId, cta }: { eventId: string; cta: string }) {
  const [state, action, pending] = useActionState(signUpAction.bind(null, eventId), {} as FormState<"name" | "email">);
  return (
    <form action={action} className="space-y-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Name"
          name="name"
          autoComplete="name"
          defaultValue={state.values?.name}
          error={state.errors?.name}
          maxLength={80}
          required
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.errors?.email}
          required
        />
      </div>
      {state.message && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-ink py-3 font-medium text-white transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Saving…" : cta}
      </button>
    </form>
  );
}
