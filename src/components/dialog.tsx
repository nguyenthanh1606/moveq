// Shared modal shell on the native <dialog>: title row, close button, Esc and click-outside to close.
"use client";

import { useId } from "react";

export function Dialog({
  ref,
  title,
  subtitle,
  onClose,
  children,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children: React.ReactNode;
}) {
  const id = useId();
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current.close()}
      className="m-auto w-[min(92vw,400px)] rounded-2xl bg-surface p-0 text-ink shadow-2xl ring-1 ring-ink/10 backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id={id} className="text-lg font-semibold tracking-tight">
              {title}
            </h2>
            {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/[0.06] hover:text-ink"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
