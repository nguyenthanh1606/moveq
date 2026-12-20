// Shared 1200×630 social preview card, rendered with next/og for the site and for each event.
import { ImageResponse } from "next/og";
import { coverBackground } from "@/components/ui";

export const ogSize = { width: 1200, height: 630 };

export function ogCard({ title, subtitle, hue }: { title: string; subtitle: string; hue: number }) {
  return new ImageResponse(
    (
      <div
        style={{
          ...coverBackground(hue),
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          color: "white",
        }}
      >
        <div style={{ fontSize: 40, fontWeight: 600, opacity: 0.85 }}>seats*</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: title.length > 40 ? 64 : 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            {title}
          </div>
          <div style={{ fontSize: 34, opacity: 0.9 }}>{subtitle}</div>
        </div>
      </div>
    ),
    ogSize,
  );
}
