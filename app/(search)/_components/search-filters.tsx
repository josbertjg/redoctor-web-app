'use client';

import { useState } from 'react';

import FilterAlt from '@material-symbols/svg-400/rounded/filter_alt.svg?svgr';
import KeyboardArrowDown from '@material-symbols/svg-400/rounded/keyboard_arrow_down.svg?svgr';
import { useTranslations } from 'next-intl';

import { formatAppointmentDayShort } from '@/app/lib/format/appointment-time';
import { isCalendarDay } from '@/app/lib/reports/period';
import {
  isSearchRadius,
  searchRadiiKm,
  type SearchRadius,
} from '@/app/lib/search/location';
import type { SearchQuery } from '@/app/lib/search/query';
import { cn } from '@/app/lib/utils';

import { Button } from '@/app/ui/button';
import { ChoiceCards } from '@/app/ui/choice-cards';
import { Icon } from '@/app/ui/icons';
import { Sheet } from '@/app/ui/sheet';
import { TextField } from '@/app/ui/text-field';

type SearchFiltersProps = {
  query: SearchQuery;
  today: string;
  onChange: (next: SearchQuery) => void;
};

type OpenSheet = 'availability' | 'distance' | 'all' | null;

/*
 * The search's filter pills on the blue scene (Figma `4701:4379`):
 * «Disponibilidad» («Lo antes posible», or from a day), «Distancia» (with a
 * point), and «Filtros» opening a combined sheet with both and «Restablecer».
 */
export function SearchFilters({ query, today, onChange }: SearchFiltersProps) {
  const t = useTranslations();
  const [open, setOpen] = useState<OpenSheet>(null);
  const hasPoint = query.location.kind !== 'country';
  const activeCount =
    (query.from !== null ? 1 : 0) +
    (hasPoint && query.radius !== 'all' ? 1 : 0);
  const changed = activeCount > 0;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <FilterChip
        label={t('availability')}
        value={
          query.from === null
            ? t('asSoonAsPossible')
            : t('search.web.fromDay', {
                date: formatAppointmentDayShort(query.from),
              })
        }
        changed={query.from !== null}
        onClick={() => {
          setOpen('availability');
        }}
      />
      {hasPoint ? (
        <FilterChip
          label={t('distance')}
          value={
            query.radius === 'all'
              ? t('allTheCountry')
              : t('search.web.radiusKm', { km: query.radius })
          }
          changed={query.radius !== 'all'}
          onClick={() => {
            setOpen('distance');
          }}
        />
      ) : null}
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setOpen('all');
        }}
        className={cn(
          'inline-flex min-h-touch items-center gap-1.5 rounded-lg px-3.5 text-label-lg shadow-sm transition-colors duration-fast ease-house outline-none focus-visible:ring-3 focus-visible:ring-pure-white/70',
          changed
            ? 'bg-blue-50 text-primary ring-2 ring-pure-white'
            : 'bg-pure-white text-text-primary hover:bg-blue-50',
        )}
      >
        <Icon icon={FilterAlt} size={18} className="shrink-0" />
        <span>{t('filters')}</span>
        {changed ? (
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-label-sm text-pure-white tabular-nums">
            {activeCount}
          </span>
        ) : null}
      </button>
      {changed ? (
        <button
          type="button"
          onClick={() => {
            onChange({ ...query, from: null, radius: 'all' });
          }}
          className="inline-flex min-h-touch items-center rounded-lg px-2.5 text-label-lg text-pure-white underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-pure-white/70"
        >
          {t('reset')}
        </button>
      ) : null}
      <AvailabilitySheet
        open={open === 'availability'}
        onOpenChange={(next) => {
          setOpen(next ? 'availability' : null);
        }}
        from={query.from}
        today={today}
        onApply={(from) => {
          setOpen(null);
          if (from !== query.from) onChange({ ...query, from });
        }}
      />
      <DistanceSheet
        open={open === 'distance'}
        onOpenChange={(next) => {
          setOpen(next ? 'distance' : null);
        }}
        radius={query.radius}
        onApply={(radius) => {
          setOpen(null);
          if (radius !== query.radius) onChange({ ...query, radius });
        }}
      />
      <UnifiedFiltersSheet
        open={open === 'all'}
        onOpenChange={(next) => {
          setOpen(next ? 'all' : null);
        }}
        query={query}
        hasPoint={hasPoint}
        today={today}
        onApply={(next) => {
          setOpen(null);
          if (next.from !== query.from || next.radius !== query.radius) {
            onChange(next);
          }
        }}
      />
    </div>
  );
}

function FilterChip({
  label,
  value,
  changed,
  onClick,
}: {
  label: string;
  value: string;
  changed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`${label}: ${value}`}
      onClick={onClick}
      className={cn(
        'inline-flex min-h-touch items-center gap-1 rounded-lg px-3.5 text-label-lg shadow-sm transition-colors duration-fast ease-house outline-none focus-visible:ring-3 focus-visible:ring-pure-white/70',
        changed
          ? 'bg-blue-50 text-primary ring-2 ring-pure-white'
          : 'bg-pure-white text-text-primary hover:bg-blue-50',
      )}
    >
      <span className={changed ? 'text-primary/80' : 'text-text-secondary'}>
        {label}:
      </span>
      <span>{value}</span>
      <Icon icon={KeyboardArrowDown} size={18} className="-mr-1" />
    </button>
  );
}

type AvailabilityChoice = 'asap' | 'custom';

function AvailabilityFields({
  choice,
  onChoice,
  day,
  onDay,
  today,
  dayProblem,
  name,
  hideLegend = false,
  legendClassName,
}: {
  choice: AvailabilityChoice;
  onChoice: (choice: AvailabilityChoice) => void;
  day: string;
  onDay: (day: string) => void;
  today: string;
  dayProblem: string | undefined;
  name: string;
  hideLegend?: boolean;
  legendClassName?: string;
}) {
  const t = useTranslations();
  return (
    <div className="flex flex-col gap-3">
      <ChoiceCards<AvailabilityChoice>
        legend={t('availability')}
        hideLegend={hideLegend}
        {...(legendClassName ? { legendClassName } : {})}
        columns={1}
        value={choice}
        options={[
          { value: 'asap', label: t('asSoonAsPossible') },
          { value: 'custom', label: t('custom') },
        ]}
        inputProps={{
          name,
          onChange: (event) => {
            onChoice(event.target.value as AvailabilityChoice);
          },
        }}
      />
      {choice === 'custom' ? (
        <TextField
          type="date"
          label={t('from')}
          min={today}
          value={day}
          onChange={(event) => {
            onDay(event.target.value);
          }}
          error={dayProblem}
          className="animate-fade-up"
        />
      ) : null}
    </div>
  );
}

function DistanceFields({
  choice,
  onChoice,
  name,
  hideLegend = false,
  legendClassName,
}: {
  choice: SearchRadius;
  onChoice: (radius: SearchRadius) => void;
  name: string;
  hideLegend?: boolean;
  legendClassName?: string;
}) {
  const t = useTranslations();
  return (
    <ChoiceCards<string>
      legend={t('distance')}
      hideLegend={hideLegend}
      {...(legendClassName ? { legendClassName } : {})}
      columns={1}
      value={String(choice)}
      options={[
        ...searchRadiiKm.map((km) => ({
          value: String(km),
          label: t('search.web.radiusKm', { km }),
        })),
        { value: 'all', label: t('allTheCountry') },
      ]}
      inputProps={{
        name,
        onChange: (event) => {
          const value = event.target.value;
          const next = value === 'all' ? 'all' : Number(value);
          if (isSearchRadius(next)) onChoice(next);
        },
      }}
    />
  );
}

function AvailabilitySheet({
  open,
  onOpenChange,
  from,
  today,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  from: string | null;
  today: string;
  onApply: (from: string | null) => void;
}) {
  const t = useTranslations();
  const [choice, setChoice] = useState<AvailabilityChoice>(
    from === null ? 'asap' : 'custom',
  );
  const [day, setDay] = useState(from ?? today);
  const [openedWith, setOpenedWith] = useState(open);
  if (open !== openedWith) {
    setOpenedWith(open);
    if (open) {
      setChoice(from === null ? 'asap' : 'custom');
      setDay(from ?? today);
    }
  }
  const dayProblem =
    choice === 'custom' && (!isCalendarDay(day) || day < today)
      ? t('geoLocation.validation.missing')
      : undefined;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('availability')}
      footer={
        <Button
          block
          shape="soft"
          onClick={() => {
            if (choice === 'asap') onApply(null);
            else if (dayProblem === undefined)
              onApply(day === today ? null : day);
          }}
        >
          {t('search.web.applyFilters')}
        </Button>
      }
    >
      <AvailabilityFields
        choice={choice}
        onChoice={setChoice}
        day={day}
        onDay={setDay}
        today={today}
        dayProblem={dayProblem}
        name="availability"
        hideLegend
      />
    </Sheet>
  );
}

function DistanceSheet({
  open,
  onOpenChange,
  radius,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  radius: SearchRadius;
  onApply: (radius: SearchRadius) => void;
}) {
  const t = useTranslations();
  const [choice, setChoice] = useState<SearchRadius>(radius);
  const [openedWith, setOpenedWith] = useState(open);
  if (open !== openedWith) {
    setOpenedWith(open);
    if (open) setChoice(radius);
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('distance')}
      footer={
        <Button
          block
          shape="soft"
          onClick={() => {
            onApply(choice);
          }}
        >
          {t('search.web.applyFilters')}
        </Button>
      }
    >
      <DistanceFields
        choice={choice}
        onChoice={setChoice}
        name="distance"
        hideLegend
      />
    </Sheet>
  );
}

function UnifiedFiltersSheet({
  open,
  onOpenChange,
  query,
  hasPoint,
  today,
  onApply,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  query: SearchQuery;
  hasPoint: boolean;
  today: string;
  onApply: (next: SearchQuery) => void;
}) {
  const t = useTranslations();
  const [availability, setAvailability] = useState<AvailabilityChoice>(
    query.from === null ? 'asap' : 'custom',
  );
  const [day, setDay] = useState(query.from ?? today);
  const [radius, setRadius] = useState<SearchRadius>(query.radius);
  const [openedWith, setOpenedWith] = useState(open);
  if (open !== openedWith) {
    setOpenedWith(open);
    if (open) {
      setAvailability(query.from === null ? 'asap' : 'custom');
      setDay(query.from ?? today);
      setRadius(query.radius);
    }
  }
  const dayProblem =
    availability === 'custom' && (!isCalendarDay(day) || day < today)
      ? t('geoLocation.validation.missing')
      : undefined;
  const hasDraftChanges =
    availability !== 'asap' || (hasPoint && radius !== 'all');

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={t('filters')}
      footer={
        <div className="flex w-full items-center gap-3">
          {hasDraftChanges ? (
            <Button
              variant="white"
              shape="soft"
              onClick={() => {
                setAvailability('asap');
                setDay(today);
                setRadius('all');
              }}
            >
              {t('reset')}
            </Button>
          ) : null}
          <Button
            block
            shape="soft"
            onClick={() => {
              if (availability === 'custom' && dayProblem !== undefined) return;
              const nextFrom =
                availability === 'asap' || day === today ? null : day;
              onApply({
                ...query,
                from: nextFrom,
                radius: hasPoint ? radius : 'all',
              });
            }}
          >
            {t('search.web.applyFilters')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        <AvailabilityFields
          choice={availability}
          onChoice={setAvailability}
          day={day}
          onDay={setDay}
          today={today}
          dayProblem={dayProblem}
          name="unified-availability"
          legendClassName="text-title-sm"
        />
        {hasPoint ? (
          <DistanceFields
            choice={radius}
            onChoice={setRadius}
            name="unified-distance"
            legendClassName="text-title-sm"
          />
        ) : null}
      </div>
    </Sheet>
  );
}
