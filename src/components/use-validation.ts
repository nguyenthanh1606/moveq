// Client-side form validation: checks a field when it loses focus, re-checks it while typing, and blocks invalid submits.
"use client";

import { useState } from "react";
import type { FieldErrors, Parsed } from "@/lib/validate";

export function useValidation<T, K extends string>(
  parse: (form: FormData) => Parsed<T, K>,
  serverErrors: FieldErrors<K> | undefined,
) {
  // Keys present here have been checked on the client; their value (or undefined) wins over the server's.
  const [client, setClient] = useState<FieldErrors<K>>({});
  const [touched, setTouched] = useState<Set<string>>(new Set());

  const check = (form: HTMLFormElement, fields: Iterable<string>) => {
    const res = parse(new FormData(form));
    const errs: FieldErrors<K> = res.ok ? {} : res.errors;
    setClient((prev) => {
      const next = { ...prev };
      for (const f of fields) next[f as K] = errs[f as K];
      return next;
    });
    return res.ok;
  };

  const fieldName = (e: { target: EventTarget }) =>
    e.target instanceof HTMLInputElement && e.target.name ? e.target.name : null;

  return {
    error: (key: K) => (key in client ? client[key] : serverErrors?.[key]),
    formProps: {
      noValidate: true,
      onBlur: (e: React.FocusEvent<HTMLFormElement>) => {
        const name = fieldName(e);
        if (!name || !e.target.value) return; // don't nag about a field the user just tabbed past
        setTouched((t) => new Set(t).add(name));
        check(e.currentTarget, [name]);
      },
      onChange: (e: React.ChangeEvent<HTMLFormElement>) => {
        const name = fieldName(e);
        if (name && touched.has(name)) check(e.currentTarget, [name]);
      },
      onSubmit: (e: React.FormEvent<HTMLFormElement>) => {
        const form = e.currentTarget;
        const names = [...form.elements].flatMap((el) => (el instanceof HTMLInputElement && el.name ? [el.name] : []));
        setTouched(new Set(names));
        if (!check(form, names)) {
          e.preventDefault();
          // Wait for the error state to render before moving focus to the first invalid field.
          setTimeout(() => form.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus());
        }
      },
    },
  };
}
