// Client sign-up form inside the registration card, validated as you type and again on the server.
"use client";

import { useActionState } from "react";
import { signUpAction, type FormState } from "@/app/actions";
import { Field } from "@/components/ui";
import { useValidation } from "@/components/use-validation";
import { parseSignupForm, type SignupKeys } from "@/lib/validate";

export function SignUpForm({ eventId, cta }: { eventId: string; cta: string }) {
  const [state, action, pending] = useActionState(signUpAction.bind(null, eventId), {} as FormState<SignupKeys>);
  const { error, formProps } = useValidation(parseSignupForm, state.errors);
  return (
    <form action={action} {...formProps} className="space-y-3">
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        placeholder="Linh Tran"
        defaultValue={state.values?.name}
        error={error("name")}
        maxLength={80}
        required
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.values?.email}
          error={error("email")}
          maxLength={254}
          required
        />
        <Field
          label="Phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="0901 234 567"
          defaultValue={state.values?.phone}
          error={error("phone")}
          maxLength={24}
          required
        />
      </div>
      <p className="text-xs text-muted">Your email and phone stay private. Other guests only see your name.</p>
      {state.message && (
        <p role="alert" className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">
          {state.message}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-ink py-3 font-medium text-on-ink transition hover:bg-ink/85 disabled:opacity-60"
      >
        {pending ? "Saving…" : cta}
      </button>
    </form>
  );
}
