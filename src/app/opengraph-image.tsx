// Default social preview for every page without its own.
import { ogCard, ogSize } from "@/lib/og";

export const alt = "Seats — fill every seat, fairly";
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ title: "Fill every seat, fairly.", subtitle: "Small events with limited seats and a fair waitlist.", hue: 320 });
}
