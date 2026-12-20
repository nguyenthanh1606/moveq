// robots.txt: everything is crawlable except private ticket pages.
import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/t/" },
    sitemap: new URL("/sitemap.xml", SITE_URL).href,
  };
}
