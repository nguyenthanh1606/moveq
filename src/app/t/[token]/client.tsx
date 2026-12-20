// Client-only bits of the ticket page: copy-link and a confirm-before-cancel submit button.
"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";

export function CopyLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(window.location.origin + path);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="mt-3 rounded-lg bg-black/[0.05] px-3 py-1.5 text-sm font-medium transition hover:bg-black/[0.09]"
    >
      {copied ? "Copied ✓" : "Copy link"}
    </button>
  );
}

export function CancelButton({ label, confirmText }: { label: string; confirmText: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
      className="text-sm font-medium text-red-600 underline-offset-4 hover:underline disabled:opacity-60"
    >
      {pending ? "Cancelling…" : label}
    </button>
  );
}
