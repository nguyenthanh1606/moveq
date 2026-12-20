// Create-event page.
import { CreateEventForm } from "./form";

export default function NewEventPage() {
  return (
    <main className="mx-auto max-w-md px-5 pt-10 pb-24">
      <h1 className="text-3xl font-semibold tracking-tight">Create an event</h1>
      <p className="mt-2 text-muted">You can share the page as soon as it&rsquo;s created.</p>
      <CreateEventForm />
    </main>
  );
}
