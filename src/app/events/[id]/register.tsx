// Register / Join Waitlist button: the sign-up dialog, which turns into the ticket (QR, link, calendar) on success.
"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { signUpAction, type SignupState } from "@/app/actions";
import { Dialog } from "@/components/dialog";
import { QrLink } from "@/components/share-dialog";
import { AddToCalendar } from "@/components/ui";
import type { EventRow } from "@/lib/seats";
import { ACCENT_BUTTON, SignUpForm } from "./signup-form";

type Props = { event: EventRow; cta: string };

export function RegisterButton(props: Props) {
  // Remount after a successful sign-up is closed, so the next open starts from an empty form.
  const [round, setRound] = useState(0);
  return <SignUpDialog key={round} {...props} onDone={() => setRound((r) => r + 1)} />;
}

function SignUpDialog({ event, cta, onDone }: Props & { onDone: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, action, pending] = useActionState(signUpAction.bind(null, event.id), {} as SignupState);
  const { ticket } = state;
  const title = !ticket ? "Your Info" : ticket.status === "confirmed" ? "You're in!" : `You're #${ticket.position} in line`;

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={ACCENT_BUTTON}>
        {cta}
      </button>
      <Dialog ref={dialog} title={title} subtitle={event.title} onClose={ticket ? onDone : undefined}>
        {ticket ? (
          <div className="mt-4 space-y-5">
            <p className={`text-sm ${ticket.status === "confirmed" ? "text-ok" : "text-warn"}`}>
              {ticket.status === "confirmed"
                ? "Your seat is reserved. Show this QR at the door."
                : "The event is full. If a seat opens up, it's yours automatically — check this ticket to see your place."}
            </p>
            <TicketLink event={event} token={ticket.token} />
            <p className="text-xs text-muted">
              Saved in this browser too, under Your tickets on Discover. Anyone with the link can cancel for you.
            </p>
            <Link href={`/t/${ticket.token}`} className={`block text-center ${ACCENT_BUTTON}`}>
              Open my ticket
            </Link>
          </div>
        ) : (
          <SignUpForm state={state} action={action} pending={pending} cta={cta} />
        )}
      </Dialog>
    </>
  );
}

function TicketLink({ event, token }: { event: EventRow; token: string }) {
  const url = `${window.location.origin}/t/${token}`;
  return (
    <>
      <div>
        <QrLink url={url} label="Ticket link" />
      </div>
      <AddToCalendar event={event} details={`Your ticket: ${url}`} />
    </>
  );
}
