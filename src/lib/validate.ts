// Form input parsing at the trust boundary: returns typed values or per-field error messages.
export type FieldErrors<K extends string> = Partial<Record<K, string>>;
type Parsed<T, K extends string> = { ok: true; value: T } | { ok: false; errors: FieldErrors<K> };

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
};

// Deliberately loose: one "@", a dot in the domain, no spaces. Real proof of ownership needs a confirmation email.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseEventForm(
  form: FormData,
  now = new Date(),
): Parsed<{ title: string; startsAt: Date; capacity: number }, "title" | "startsAt" | "capacity"> {
  const errors: FieldErrors<"title" | "startsAt" | "capacity"> = {};
  const title = str(form, "title");
  // datetime-local has no zone; it's read in the server's timezone (see README assumptions).
  const startsAt = new Date(str(form, "startsAt"));
  const capacityRaw = str(form, "capacity");
  const capacity = Number(capacityRaw);

  if (!title) errors.title = "Give your event a name.";
  else if (title.length > 120) errors.title = "Keep the name under 120 characters.";
  if (Number.isNaN(startsAt.getTime())) errors.startsAt = "Pick a date and time.";
  else if (startsAt <= now) errors.startsAt = "The event must start in the future.";
  if (!/^\d+$/.test(capacityRaw) || capacity < 1 || capacity > 10000)
    errors.capacity = "Capacity must be a whole number between 1 and 10,000.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, startsAt, capacity } };
}

export function parseSignupForm(form: FormData): Parsed<{ name: string; email: string }, "name" | "email"> {
  const errors: FieldErrors<"name" | "email"> = {};
  const name = str(form, "name");
  const email = str(form, "email");

  if (!name) errors.name = "Tell us your name.";
  else if (name.length > 80) errors.name = "Keep your name under 80 characters.";
  if (!EMAIL.test(email) || email.length > 254) errors.email = "Enter a valid email address.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { name, email } };
}
