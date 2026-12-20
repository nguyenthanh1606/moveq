// Client-only bits of the ticket page: QR with copyable link and the cancel popup.
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cancelAction } from "@/app/actions";
import { Dialog } from "@/components/dialog";
import { QrLink } from "@/components/share-dialog";

/** Ticket QR plus copyable link; the origin is only known in the browser. */
export function TicketQr({ path }: { path: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(window.location.origin + path), [path]);
  return url ? <QrLink url={url} label="Ticket link" /> : <div className="mt-5 h-[19rem]" />;
}

const AUTO_CONFIRM_S = 5;

/** Cancel popup: keep the ticket, or confirm; it confirms by itself after 5s, then goes home. */
export function CancelTicket({ token, label, confirmText }: { token: string; label: string; confirmText: string }) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [left, setLeft] = useState<number | null>(null);

  const confirm = () => {
    setLeft(null);
    startTransition(async () => {
      await cancelAction(token);
      router.push("/");
    });
  };

  useEffect(() => {
    if (left === null) return;
    const t = setTimeout(() => (left <= 1 ? confirm() : setLeft(left - 1)), 1000);
    return () => clearTimeout(t);
  });

  return (
    <>
      <button
        type="button"
        onClick={() => {
          dialog.current?.showModal();
          setLeft(AUTO_CONFIRM_S);
        }}
        className="text-sm font-medium text-danger underline-offset-4 hover:underline"
      >
        {label}
      </button>
      {/* Closing the popup any other way (Esc, ✕, backdrop) keeps the ticket. */}
      <Dialog ref={dialog} title={label} onClose={() => !pending && setLeft(null)}>
        <p className="mt-3 text-sm text-muted">{confirmText}</p>
        <p className="mt-2 text-sm font-medium" aria-live="polite">
          {pending ? "Cancelling…" : `Cancelling automatically in ${left ?? AUTO_CONFIRM_S}s, then back to home.`}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => dialog.current?.close()}
            className="flex-1 rounded-lg bg-ink py-2.5 font-medium text-on-ink transition hover:bg-ink/85 disabled:opacity-60"
          >
            Keep my ticket
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={confirm}
            className="flex-1 rounded-lg bg-danger-bg py-2.5 font-medium text-danger transition hover:opacity-85 disabled:opacity-60"
          >
            {pending ? "Cancelling…" : "Yes, cancel"}
          </button>
        </div>
      </Dialog>
    </>
  );
}
