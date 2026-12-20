// Per-browser memory of the tickets you booked and the events you created, kept in httpOnly cookies.
import { cookies } from "next/headers";

export type MineKind = "tickets" | "hosted";

// Ticket tokens are base64url and event ids are [a-z0-9-], so "." never appears inside a value.
const SEP = ".";
// shortcut: newest 40 per kind (~1.4 KB cookie); move to accounts if people need more or cross-device.
const MAX = 40;

export async function readMine(kind: MineKind): Promise<string[]> {
  const raw = (await cookies()).get(kind)?.value;
  return raw ? raw.split(SEP).filter(Boolean) : [];
}

/** Server Functions only: cookies can't be set while a page renders. */
export async function remember(kind: MineKind, value: string) {
  const list = [value, ...(await readMine(kind)).filter((v) => v !== value)].slice(0, MAX);
  (await cookies()).set(kind, list.join(SEP), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 400 * 24 * 3600, // browsers cap cookie lifetime at 400 days
    path: "/",
  });
}
