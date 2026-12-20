// Register / Join Waitlist button that opens the "Your Info" sign-up dialog.
"use client";

import { useRef } from "react";
import { Dialog } from "@/components/dialog";
import { ACCENT_BUTTON, SignUpForm } from "./signup-form";

export function RegisterButton({ eventId, eventTitle, cta }: { eventId: string; eventTitle: string; cta: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={ACCENT_BUTTON}>
        {cta}
      </button>
      <Dialog ref={dialog} title="Your Info" subtitle={eventTitle}>
        <SignUpForm eventId={eventId} cta={cta} />
      </Dialog>
    </>
  );
}

