// Serves an event as an .ics file for Apple Calendar, Outlook and any other calendar app.
import { getDb } from "@/lib/db";
import { icsFile } from "@/lib/calendar";
import { getEventView } from "@/lib/seats";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await getEventView(await getDb(), id);
  if (!view) return new Response("Not found", { status: 404 });
  const url = new URL(`/events/${id}`, req.url).toString();
  return new Response(icsFile(view.event, url), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${id}.ics"`,
    },
  });
}
