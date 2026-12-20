// Social preview for an event: its title and date on the event's own cover colours.
import { getDb } from "@/lib/db";
import { hueOf, when } from "@/lib/format";
import { ogCard, ogSize } from "@/lib/og";
import { getEventView } from "@/lib/seats";

export const alt = "Event on Seats";
export const size = ogSize;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await getEventView(await getDb(), id);
  if (!view) return ogCard({ title: "Event not found", subtitle: "seats", hue: 0 });
  const w = when(view.event.starts_at);
  return ogCard({ title: view.event.title, subtitle: `${w.long} · ${w.time}`, hue: hueOf(view.event.id) });
}
