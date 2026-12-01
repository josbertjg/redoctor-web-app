'use client';

import { useId, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { ForSpecialists, OwnPreview } from '@/app/ui/booking/booking-notices';
import { Button } from '@/app/ui/button';
import { FieldError } from '@/app/ui/field-error';
import { useReducedMotion } from '@/app/ui/motion';
import { missingBookingSection, warnMissing } from '@/app/ui/scroll-to-missing';
import { Skeleton } from '@/app/ui/skeleton';

import { useSession } from '@/app/hooks/use-session';

import { BookingPicker } from './booking-picker';
import { useProfileBooking } from './profile-booking';

/*
 * «Agendar cita» beside the profile, from laptops up (Figma, 2026-11-16):
 * outer rounded card (`overflow-hidden`) so the inner scrollbar never squares
 * off its right corners, and a sticky footer so «Agendar» stays in view at
 * all times. Clicking without a date or slot scrolls straight to the missing
 * section and shows a clear warning toast.
 */
export function BookingPanel({ titleId }: { titleId: string }) {
  const t = useTranslations();
  const booking = useProfileBooking();
  const session = useSession();
  const reducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLElement>(null);
  const problemId = useId();
  const [problem, setProblem] = useState<string | null>(null);
  // Said until both a day and an hour are chosen, then gone.
  const shownProblem =
    booking.day === null || booking.time === null ? problem : null;

  return (
    <section
      ref={panelRef}
      aria-labelledby={titleId}
      className="flex flex-col overflow-hidden rounded-xl bg-pure-white shadow-md lg:max-h-[calc(100dvh-3rem)]"
    >
      <header className="shrink-0 px-6 pt-6 pb-4 sm:px-8 sm:pt-7">
        <h2
          id={titleId}
          className="text-subtitle-l font-medium text-pure-black"
        >
          {t('search.bookAppointment')}
        </h2>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pt-1 pb-6 sm:px-8">
        {booking.offer === 'own' ? (
          <OwnPreview {...booking.ownerNotice} />
        ) : booking.offer === 'none' ? (
          <ForSpecialists
            onSwitchAccount={() => {
              void session.signOut();
            }}
          />
        ) : booking.offer === 'wait' ? (
          <Skeleton aria-hidden="true" className="h-96 w-full rounded-lg" />
        ) : (
          <BookingPicker />
        )}
      </div>
      {booking.offer === 'book' ? (
        <footer className="shrink-0 border-t border-divider bg-pure-white px-6 pt-3 pb-5 sm:px-8 sm:pb-6">
          <div className="flex flex-col gap-2">
            <FieldError
              id={problemId}
              message={shownProblem ?? undefined}
              className="text-center"
            />
            <Button
              block
              shape="soft"
              aria-describedby={shownProblem === null ? undefined : problemId}
              onClick={() => {
                if (booking.officeId === '') {
                  setProblem(t('search.selectOffice'));
                  warnMissing(
                    t('appointments.missing.office'),
                    missingBookingSection(panelRef.current, 'office'),
                    reducedMotion,
                  );
                  return;
                }
                if (booking.day === null) {
                  setProblem(t('pickADate'));
                  warnMissing(
                    t('appointments.missing.date'),
                    missingBookingSection(panelRef.current, 'date'),
                    reducedMotion,
                  );
                  return;
                }
                if (booking.time === null) {
                  setProblem(t('search.selectASlot'));
                  warnMissing(
                    t('appointments.missing.slot'),
                    missingBookingSection(panelRef.current, 'slot'),
                    reducedMotion,
                  );
                  return;
                }
                setProblem(null);
                booking.openDialog('patient');
              }}
            >
              {t('book')}
            </Button>
          </div>
        </footer>
      ) : null}
    </section>
  );
}
