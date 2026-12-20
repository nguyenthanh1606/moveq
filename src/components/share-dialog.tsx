// Share button that opens a dialog with the event link (copyable) and a QR code.
"use client";

import QRCode from "qrcode";
import { useRef, useState } from "react";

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
  const [qr, setQr] = useState("");
  const [copied, setCopied] = useState(false);

  async function open() {
    const full = window.location.origin + path;
    setUrl(full);
    setCopied(false);
    dialog.current?.showModal();
    setQr(await QRCode.toString(full, { type: "svg", margin: 0, errorCorrectionLevel: "M" }));
  }

  async function copy() {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={open}
          aria-label={`Share ${title}`}
          className="grid size-8 place-items-center rounded-full text-muted transition hover:bg-black/[0.06] hover:text-ink"
        >
          <ShareIcon />
        </button>
      ) : (
        <button
          type="button"
          onClick={open}
          className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.05] px-3 py-1.5 text-sm font-medium text-ink/80 transition hover:bg-black/[0.09] hover:text-ink"
        >
          <ShareIcon /> Share
        </button>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="share-title"
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="m-auto w-[min(92vw,380px)] rounded-2xl bg-white p-0 shadow-2xl ring-1 ring-black/5 backdrop:bg-black/30 backdrop:backdrop-blur-[2px]"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 id="share-title" className="text-lg font-semibold tracking-tight">
                Share event
              </h2>
              <p className="truncate text-sm text-muted">{title}</p>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close"
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-black/[0.06] hover:text-ink"
            >
              ✕
            </button>
          </div>

          <div className="mx-auto mt-5 grid aspect-square w-48 place-items-center rounded-xl bg-white p-3 ring-1 ring-line">
            {qr ? (
              <div
                role="img"
                aria-label="QR code for the event link"
                className="size-full [&>svg]:size-full"
                // SVG markup generated locally by the qrcode library from our own URL.
                dangerouslySetInnerHTML={{ __html: qr }}
              />
            ) : (
              <div className="size-full animate-pulse rounded-lg bg-black/[0.04]" />
            )}
          </div>
          <p className="mt-2 text-center text-xs text-muted">Scan to open on a phone</p>

          <div className="mt-5 flex items-center gap-2 rounded-lg bg-black/[0.04] p-1.5 pl-3">
            <input
              readOnly
              value={url}
              aria-label="Event link"
              onFocus={(e) => e.currentTarget.select()}
              className="min-w-0 flex-1 bg-transparent font-mono text-[13px] text-ink/80 outline-none"
            />
            <button
              type="button"
              onClick={copy}
              className="shrink-0 rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white transition hover:bg-ink/85"
            >
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </div>
      </dialog>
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
