// Form input parsing shared by client (instant feedback) and server (the real trust boundary).
export type FieldErrors<K extends string> = Partial<Record<K, string>>;
export type Parsed<T, K extends string> = { ok: true; value: T } | { ok: false; errors: FieldErrors<K> };

export type EventKeys = "title" | "startsAt" | "capacity";
export type SignupKeys = "name" | "email" | "phone";

const str = (form: FormData, key: string) => {
  const v = form.get(key);
  return typeof v === "string" ? v.trim() : "";
};

// Deliberately loose: one "@", a dot in the domain, no spaces. Real proof of ownership needs a confirmation email.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Accepts a Vietnamese local number (0 + 9 digits) or an international one (+ and 8-15 digits).
 * Spaces, dots, dashes and parentheses are allowed while typing and stripped before storing.
 */
export function normalizePhone(raw: string): string | null {
  if (!/^[\d\s().+-]+$/.test(raw)) return null;
  const compact = raw.replace(/[\s().-]/g, "");
  if (/^0\d{9}$/.test(compact) || /^\+\d{8,15}$/.test(compact)) return compact;
  return null;
}

export function parseEventForm(
  form: FormData,
  now = new Date(),
): Parsed<{ title: string; startsAt: Date; capacity: number }, EventKeys> {
  const errors: FieldErrors<EventKeys> = {};
  const title = str(form, "title");
  const startsAtRaw = str(form, "startsAt");
  // datetime-local has no zone; it's read in the server's timezone (see README assumptions).
  const startsAt = new Date(startsAtRaw);
  const capacityRaw = str(form, "capacity");
  const capacity = Number(capacityRaw);

  if (!title) errors.title = "Give your event a name.";
  else if (title.length < 3) errors.title = "Use at least 3 characters.";
  else if (title.length > 120) errors.title = "Keep the name under 120 characters.";

  if (!startsAtRaw || Number.isNaN(startsAt.getTime())) errors.startsAt = "Pick a date and time.";
  else if (startsAt <= now) errors.startsAt = "The event must start in the future.";
  else if (startsAt.getTime() - now.getTime() > 2 * 365 * 24 * 3600 * 1000)
    errors.startsAt = "Pick a date within the next 2 years.";

  if (!capacityRaw) errors.capacity = "How many seats are there?";
  else if (!/^\d+$/.test(capacityRaw) || capacity < 1 || capacity > 10000)
    errors.capacity = "Use a whole number from 1 to 10,000.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: { title, startsAt, capacity } };
}

export function parseSignupForm(form: FormData): Parsed<{ name: string; email: string; phone: string }, SignupKeys> {
  const errors: FieldErrors<SignupKeys> = {};
  const name = str(form, "name").replace(/\s+/g, " ");
  const email = str(form, "email");
  const phone = normalizePhone(str(form, "phone"));

  if (!name) errors.name = "Tell us your name.";
  else if (name.length < 2) errors.name = "Use at least 2 characters.";
  else if (name.length > 80) errors.name = "Keep your name under 80 characters.";

  if (!email) errors.email = "Enter your email.";
  else if (!EMAIL.test(email) || email.length > 254) errors.email = "That doesn't look like an email address.";

  if (!str(form, "phone")) errors.phone = "Enter your phone number.";
  else if (!phone) errors.phone = "Use a number like 0901 234 567 or +84 901 234 567.";

  return Object.keys(errors).length || !phone
    ? { ok: false, errors }
    : { ok: true, value: { name, email, phone } };
}
