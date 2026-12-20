// Share button that opens a dialog with the event link (copyable) and a QR code.
"use client";

import { useEffect, useRef, useState } from "react";
import { Dialog } from "./dialog";

export function ShareButton({
  path,
  title,
  variant = "pill",
}: {
  path: string;
  title: string;
  variant?: "pill" | "icon";
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");

  function open() {
    setUrl(window.location.origin + path);
    dialog.current?.showModal();
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={open}
          aria-label={`Share ${title}`}
          className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-ink/[0.06] hover:text-ink"
        >
          <ShareIcon />
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          className="inline-flex items-center gap-1.5 rounded-full bg-ink/[0.05] px-3 py-1.5 text-sm font-medium text-ink/80 transition hover:bg-ink/[0.09] hover:text-ink"
        >
          <ShareIcon /> Share
        </button>
      )}

      <Dialog ref={dialog} title="Share event" subtitle={title}>
        {url && <QrLink url={url} label="Event link" />}
      </Dialog>
    </>
  );
}

/** QR code for a URL plus a copyable link row; also used by the sign-up success dialog. */
export function QrLink({ url, label }: { url: string; label: string }) {
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let live = true;
    // Loaded on demand: the QR library is the biggest client dependency and only needed once a dialog opens.
    import("qrcode")
      .then((QRCode) => QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" }))
      .then((svg) => live && setQr(svg));
    return () => {
      live = false;
    };
  }, [url]);

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      <div className="mx-auto mt-5 grid aspect-square w-48 place-items-center rounded-xl bg-white p-3 ring-1 ring-line">
        {qr ? (
          <div
            role="img"
            aria-label={`QR code for the ${label.toLowerCase()}`}
            className="size-full [&>svg]:size-full"
            // SVG markup generated locally by the qrcode library from our own URL.
            dangerouslySetInnerHTML={{ __html: qr }}
          />
        ) : (
          <div className="size-full animate-pulse rounded-lg bg-ink/[0.04]" />
        )}
      </div>
      <p className="mt-2 text-center text-xs text-muted">Scan to open on a phone</p>

      <div className="mt-5 flex items-center gap-2 rounded-lg bg-ink/[0.04] p-1.5 pl-3">
        <input
          readOnly
          value={url}
          aria-label={label}
          onFocus={(e) => e.currentTarget.select()}
          className="min-w-0 flex-1 bg-transparent font-mono text-[13px] text-ink/80 outline-none"
        />
        <button
          type="button"
          onClick={copy}
          className="shrink-0 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-on-ink transition hover:bg-ink/85"
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
    </>
  );
}

function ShareIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M12 3v12M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
