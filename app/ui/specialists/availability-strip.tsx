import Link from 'next/link';

import { useTranslations } from 'next-intl';

import {
  formatAppointmentDay,
  formatDayMonthShort,
  formatWeekdayShort,
} from '@/app/lib/format/appointment-time';
import { routes } from '@/app/lib/routes';
import type { SearchResultDay } from '@/app/lib/schemas/search';
import { cn } from '@/app/lib/utils';

import { FadingRow } from '@/app/ui/fading-row';

/** Seven days across the card (Figma `4701:4379`), plus «Más fechas» for the rest. */
const shownDays = 7;

type AvailabilityStripProps = {
  specialistId: string;
  specialistName: string;
  officeId: string;
  days: readonly SearchResultDay[];
  className?: string;
};

/*
 * The nearest office's next days, as the app's strip under each specialist:
 * a free day opens the booking on it (M15, `?date=`), a full one says so,
 * and «Más fechas» opens the booking's calendar. Nothing in the next days:
 * the strip says that instead. It renders where its card does, on the
 * server too: only the row's faded sides need the browser (FadingRow).
 */
export function AvailabilityStrip({
  specialistId,
  specialistName,
  officeId,
  days,
  className,
}: AvailabilityStripProps) {
  const t = useTranslations();
  const shown = days.slice(0, shownDays);

  if (shown.length === 0) {
    return (
      <p className={cn('text-body-sm text-text-secondary', className)}>
        {t('search.web.noNextDays')}
      </p>
    );
  }

  const cell =
    'flex min-h-15 min-w-18 shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-md px-2 py-2 text-center';

  return (
    <FadingRow
      role="group"
      aria-label={t('search.web.nextDays')}
      // Above the card's own link (specialist-card.tsx): the days keep their
      // taps. The snap counts from the padding: the first day starts whole,
      // the row unscrolled, and only the far side fades.
      className={cn(
        'relative z-10 -mx-5 flex snap-x scroll-px-5 scrollbar-none gap-1.5 overflow-x-auto px-5',
        className,
      )}
    >
      {shown.map((day) => {
        // As the app paints a free day: black words on the green's lightest tint.
        const words = (
          <>
            <span className="text-label-sm capitalize">
              {formatWeekdayShort(day.date)}
            </span>
            <span className="text-label-md">
              {formatDayMonthShort(day.date)}
            </span>
          </>
        );
        return day.available ? (
          <Link
            key={day.date}
            href={routes.book(specialistId, officeId, day.date)}
            rel="nofollow"
            aria-label={t('search.web.bookOn', {
              name: specialistName,
              date: formatAppointmentDay(day.date),
            })}
            className={cn(
              cell,
              'bg-green-50 text-pure-black transition-[translate,background-color,box-shadow] duration-fast ease-house outline-none hover:-translate-y-0.5 hover:bg-green-100 hover:shadow-sm focus-visible:ring-3 focus-visible:ring-ring/50',
            )}
          >
            {words}
            <span className="text-label-sm">{t('available')}</span>
          </Link>
        ) : (
          <span
            key={day.date}
            aria-label={t('search.web.fullOn', {
              date: formatAppointmentDay(day.date),
            })}
            className={cn(cell, 'bg-white-500 text-grey-700')}
          >
            {words}
            <span className="text-label-sm">{t('notAvailable')}</span>
          </span>
        );
      })}
      <Link
        href={routes.book(specialistId, officeId)}
        rel="nofollow"
        className={cn(
          cell,
          'border border-grey-200 bg-pure-white px-2.5 text-label-md font-semibold whitespace-nowrap text-primary transition-[background-color,border-color] duration-fast ease-house outline-none hover:border-primary hover:bg-info-light focus-visible:ring-3 focus-visible:ring-ring/50',
        )}
      >
        {t('search.web.moreDates')}
      </Link>
    </FadingRow>
  );
}
