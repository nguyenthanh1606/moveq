// sitemap.xml: the static pages plus every event page.
import type { MetadataRoute } from "next";
import { getDb } from "@/lib/db";
import { listEvents } from "@/lib/seats";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => new URL(path, SITE_URL).href;
  const events = await listEvents(await getDb());
  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/events"), changeFrequency: "daily", priority: 0.9 },
    { url: url("/events/new"), changeFrequency: "yearly", priority: 0.5 },
    ...events.map((e) => ({ url: url(`/events/${e.id}`), changeFrequency: "daily" as const, priority: 0.7 })),
  ];
}
