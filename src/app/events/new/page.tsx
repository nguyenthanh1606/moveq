// Create-event page.
import type { Metadata } from "next";
import { CreateEventForm } from "./form";

export const metadata: Metadata = {
  title: "Create an event",
  description: "Set a capacity, share one link, and let Seats run a fair waitlist for you.",
  alternates: { canonical: "/events/new" },
};

export default function NewEventPage() {
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-24">
      <h1 className="text-3xl font-semibold tracking-tight">Create an event</h1>
      <p className="reveal mt-2 text-muted">You can share the page as soon as it&rsquo;s created.</p>
      <CreateEventForm />
    </main>
  );
}
