'use client';

import { useId, useState, type ReactNode, type SubmitEvent } from 'react';

import AccountBalance from '@material-symbols/svg-400/rounded/account_balance.svg?svgr';
import CheckCircleFill from '@material-symbols/svg-400/rounded/check_circle-fill.svg?svgr';
import ChevronRight from '@material-symbols/svg-400/rounded/chevron_right.svg?svgr';
import Schedule from '@material-symbols/svg-400/rounded/schedule.svg?svgr';
import Search from '@material-symbols/svg-400/rounded/search.svg?svgr';
import { useTranslations } from 'next-intl';

import {
  bankByCode,
  bankLabel,
  searchBanks,
  type VenezuelanBank,
} from '@/app/lib/billing/banks';
import {
  formatDayMonthLong,
  formatWeekdayLong,
  hourAgreement,
} from '@/app/lib/format/appointment-time';
import { formatCalendarDate, formatTime } from '@/app/lib/format/dates';
import {
  formatBillingAmount,
  formatBolivaresForBank,
  formatRate,
} from '@/app/lib/format/money';
import { formatNationalPhone, venezuelaCode } from '@/app/lib/format/phone';
import { addDays } from '@/app/lib/reports/period';
import {
  referenceMaxLength,
  referenceMinLength,
  type Money,
  type PaymentDestination,
  type PaymentMethod,
} from '@/app/lib/schemas/billing';
import { cn } from '@/app/lib/utils';

import { Button } from '@/app/ui/button';
import { EmptyState } from '@/app/ui/empty-state';
import { FieldError } from '@/app/ui/field-error';
import { Icon } from '@/app/ui/icons';
import { TextField } from '@/app/ui/text-field';

import { CopyButton } from './copy-button';

import type { UseFormRegisterReturn } from 'react-hook-form';

export type ReportSubStep =
  'instructions' | 'origin' | 'reference' | 'bank' | 'date' | 'confirm';

export const subStepNumber: Record<ReportSubStep, number> = {
  instructions: 2,
  origin: 3,
  reference: 4,
  bank: 5,
  date: 6,
  confirm: 7,
};

const accountTypeKeys = {
  CORRIENTE: 'acquire.accountType.checking',
  AHORRO: 'acquire.accountType.savings',
  UNKNOWN: 'acquire.accountType.unknown',
} as const;

function StepHeader({
  title,
  description,
}: {
  title: string;
  description?: string | undefined;
}) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-title-lg font-semibold text-text-primary sm:text-headline-sm">
        {title}
      </h1>
      {description ? (
        <p className="text-body-md text-text-secondary">{description}</p>
      ) : null}
    </header>
  );
}

function StepFooter({
  onBack,
  primary,
}: {
  onBack: () => void;
  primary?: ReactNode;
}) {
  const tRoot = useTranslations();
  return (
    <div className="flex items-center justify-between gap-3 pt-2 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-5 max-sm:border-t max-sm:border-divider max-sm:bg-pure-white/95 max-sm:px-5 max-sm:pt-3 max-sm:pb-[max(env(safe-area-inset-bottom),--spacing(3))] max-sm:backdrop-blur-xs">
      <Button type="button" variant="white" shape="soft" onClick={onBack}>
        {tRoot('back')}
      </Button>
      {primary}
    </div>
  );
}

/* ---------- Step 2 of 7: Instructions (`4801:809`) ----------------------- */

export function InstructionsSubStep({
  method,
  amountVes,
  amountUsd,
  rate,
  validUntil,
  destination,
  onBack,
  onContinue,
}: {
  method: PaymentMethod;
  amountVes: Money;
  amountUsd: Money;
  rate: string;
  validUntil: string | null;
  destination: PaymentDestination;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();

  const bankName = (code: string, name: string) =>
    code === '' ? name : bankLabel({ code, name });
  const mobile = method === 'MOBILE_PAYMENT' ? destination.mobilePayment : null;
  const transfer = method === 'BANK_TRANSFER' ? destination.bankTransfer : null;
  const details = mobile
    ? [
        {
          key: 'bank',
          label: t('acquire.fields.bankName'),
          value: bankName(mobile.bankCode, mobile.bankName),
        },
        {
          key: 'document',
          label: t('acquire.fields.document'),
          value: mobile.document,
        },
        {
          key: 'phone',
          label: t('acquire.fields.phone'),
          value: mobile.phone,
        },
      ]
    : transfer
      ? [
          {
            key: 'bank',
            label: t('acquire.fields.bankName'),
            value: bankName(transfer.bankCode, transfer.bankName),
          },
          {
            key: 'account',
            label: t('acquire.fields.account'),
            value: transfer.account,
          },
          {
            key: 'holder',
            label: t('acquire.fields.holder'),
            value: transfer.holder,
          },
          {
            key: 'document',
            label: t('acquire.fields.document'),
            value: transfer.document,
          },
          {
            key: 'type',
            label: t('acquire.fields.accountType'),
            value: t(accountTypeKeys[transfer.accountType]),
          },
        ]
      : [];

  const bankFigure = formatBolivaresForBank(amountVes.amount);
  const everything = [
    ...details.map((detail) => `${detail.label}: ${detail.value}`),
    `${t('acquire.fields.amount')}: ${bankFigure}`,
  ].join('\n');
  const validTime = validUntil ? formatTime(validUntil) : null;

  return (
    <div className="flex flex-col gap-5">
      <StepHeader
        title={t('acquire.instructions.title')}
        description={t('acquire.instructions.description')}
      />

      {details.length > 0 ? (
        <div className="flex flex-col gap-4">
          <dl className="flex flex-col divide-y divide-white-500">
            {details.map((detail) => (
              <div
                key={detail.key}
                className="flex flex-col gap-1 py-3 first:pt-0 sm:flex-row sm:items-center sm:gap-4"
              >
                <dt className="shrink-0 text-body-xs font-semibold text-text-primary sm:w-40">
                  {detail.label}
                </dt>
                <dd className="flex min-w-0 flex-1 items-center justify-between gap-3">
                  <span className="min-w-0 text-body-xs break-all text-text-secondary">
                    {detail.value}
                  </span>
                  <CopyButton value={detail.value} label={detail.label} />
                </dd>
              </div>
            ))}
            <div className="flex flex-col gap-1 py-3 last:pb-0 sm:flex-row sm:items-center sm:gap-4">
              <dt className="shrink-0 text-body-xs font-semibold text-text-primary sm:w-40">
                {t('acquire.fields.amount')}
              </dt>
              <dd className="flex min-w-0 flex-1 items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-body-xs font-bold text-text-primary tabular-nums">
                    {formatBillingAmount(amountVes)}
                  </span>
                  <span className="text-body-sm text-text-secondary">
                    {t('pay.reference', {
                      usd: formatBillingAmount(amountUsd),
                      rate: formatRate(rate),
                    })}
                  </span>
                  {validTime ? (
                    <span className="inline-flex items-center gap-1 text-body-sm font-medium text-warning-800">
                      <Icon icon={Schedule} size={16} />
                      {t('pay.validUntil', {
                        time: validTime,
                        hour: hourAgreement(validTime),
                      })}
                    </span>
                  ) : null}
                </span>
                <CopyButton
                  value={bankFigure}
                  label={t('acquire.fields.amount')}
                />
              </dd>
            </div>
          </dl>

          <CopyButton
            value={everything}
            label={t('acquire.instructions.title')}
            variant="outline"
            className="h-control w-fit rounded-full px-4 text-body-xxs"
          >
            {t('pay.copyAll')}
          </CopyButton>
        </div>
      ) : (
        <p
          role="status"
          className="animate-fade-in rounded-lg bg-warning-50 p-3 text-body-md text-warning-800"
        >
          {tRoot('apiErrors.billingErrors.methodUnavailable')}
        </p>
      )}

      <StepFooter
        onBack={onBack}
        primary={
          details.length > 0 ? (
            <Button type="button" shape="soft" onClick={onContinue}>
              {t('acquire.instructions.action')}
            </Button>
          ) : undefined
        }
      />
    </div>
  );
}

/* ---------- Step 3 of 7: Origin (phone / account) ------------------------ */

export function OriginSubStep({
  method,
  registration,
  error,
  onBack,
  onContinue,
}: {
  method: PaymentMethod;
  registration: UseFormRegisterReturn;
  error: string | undefined;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <StepHeader
        title={
          method === 'MOBILE_PAYMENT'
            ? t('acquire.payerPhone.title')
            : t('pay.origin.accountTitle')
        }
        description={
          method === 'MOBILE_PAYMENT'
            ? t('acquire.payerPhone.description')
            : t('pay.origin.accountDescription')
        }
      />

      {method === 'MOBILE_PAYMENT' ? (
        <TextField
          label={t('acquire.fields.payerPhone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          error={error}
          leading={
            <span className="pl-3 text-body-xs text-text-secondary">
              {venezuelaCode}
            </span>
          }
          {...registration}
        />
      ) : (
        <TextField
          label={t('pay.origin.accountLabel')}
          inputMode="numeric"
          autoComplete="off"
          placeholder={t('pay.origin.accountHint')}
          error={error}
          {...registration}
        />
      )}

      <StepFooter
        onBack={onBack}
        primary={
          <Button type="submit" shape="soft">
            {tRoot('continue')}
          </Button>
        }
      />
    </form>
  );
}

/* ---------- Step 4 of 7: Reference (`4801:1146`) ------------------------- */

export function ReferenceSubStep({
  registration,
  error,
  onBack,
  onContinue,
}: {
  registration: UseFormRegisterReturn;
  error: string | undefined;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('billing.acquire');
  const tRoot = useTranslations();

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <StepHeader
        title={t('reference.title')}
        description={t('reference.description')}
      />

      <TextField
        label={t('fields.reference')}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t('reference.hint')}
        hint={
          error
            ? undefined
            : t('reference.hintLength', {
                min: referenceMinLength,
                max: referenceMaxLength,
              })
        }
        error={error}
        {...registration}
      />

      <StepFooter
        onBack={onBack}
        primary={
          <Button type="submit" shape="soft">
            {tRoot('continue')}
          </Button>
        }
      />
    </form>
  );
}

/* ---------- Step 5 of 7: Bank (`4801:1660`) ------------------------------ */

export function BankSubStep({
  selectedCode,
  error,
  onPick,
  onBack,
  onContinue,
}: {
  selectedCode: string;
  error: string | undefined;
  onPick: (bank: VenezuelanBank) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('billing.acquire.bank');
  const tRoot = useTranslations();
  const errorId = useId();
  const [query, setQuery] = useState('');
  const results = searchBanks(query);

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <StepHeader title={t('title')} />

      <TextField
        label={t('search')}
        type="search"
        autoComplete="off"
        placeholder={t('search')}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        leading={<Icon icon={Search} size={18} className="ml-3 text-primary" />}
      />

      {results.length === 0 ? (
        <EmptyState
          headingLevel={2}
          icon={Search}
          title={t('emptyTitle')}
          description={t('emptyDescription')}
          className="py-4"
        />
      ) : (
        <div
          data-pay-bank-list=""
          className="overflow-hidden rounded-xl border border-white-500"
        >
          <ul
            aria-describedby={error ? errorId : undefined}
            className="max-h-64 divide-y divide-white-500 overflow-y-auto p-1.5"
          >
            {results.map((bank) => {
              const selected = bank.code === selectedCode;
              return (
                <li key={bank.code}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      onPick(bank);
                    }}
                    className={cn(
                      'flex min-h-touch w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left transition-colors duration-fast ease-house outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                      selected
                        ? 'bg-blue-50 font-semibold text-primary'
                        : 'text-text-primary hover:bg-surface-variant',
                    )}
                  >
                    <Icon
                      icon={AccountBalance}
                      size={20}
                      className={cn(
                        'shrink-0',
                        selected ? 'text-primary' : 'text-grey-500',
                      )}
                    />
                    <span className="flex-1 text-body-md">
                      {bankLabel(bank)}
                    </span>
                    <Icon
                      icon={selected ? CheckCircleFill : ChevronRight}
                      size={20}
                      className={cn(
                        'shrink-0',
                        selected ? 'text-primary' : 'text-grey-400',
                      )}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <FieldError id={errorId} message={error} />

      <StepFooter
        onBack={onBack}
        primary={
          <Button type="submit" shape="soft">
            {tRoot('continue')}
          </Button>
        }
      />
    </form>
  );
}

/* ---------- Step 6 of 7: Date (`4801:2020`) ------------------------------ */

export function DateSubStep({
  paidOn,
  today,
  earliest,
  error,
  onSelectDate,
  onBack,
  onContinue,
}: {
  paidOn: string;
  today: string;
  earliest: string;
  error: string | undefined;
  onSelectDate: (date: string) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('billing.acquire');
  const tRoot = useTranslations();
  const groupName = useId();
  const errorId = useId();
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const weekday = formatWeekdayLong(twoDaysAgo);
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);

  const isPreset =
    paidOn === today || paidOn === yesterday || paidOn === twoDaysAgo;
  const [customOpen, setCustomOpen] = useState(() => !isPreset);

  const presets = [
    {
      key: today,
      label: t('date.today', { date: formatDayMonthLong(today) }),
      checked: !customOpen && paidOn === today,
      pick: () => {
        setCustomOpen(false);
        onSelectDate(today);
      },
    },
    {
      key: yesterday,
      label: t('date.yesterday', { date: formatDayMonthLong(yesterday) }),
      checked: !customOpen && paidOn === yesterday,
      pick: () => {
        setCustomOpen(false);
        onSelectDate(yesterday);
      },
    },
    {
      key: twoDaysAgo,
      label: t('date.weekdayDate', {
        weekday: capitalizedWeekday,
        date: formatDayMonthLong(twoDaysAgo),
      }),
      checked: !customOpen && paidOn === twoDaysAgo,
      pick: () => {
        setCustomOpen(false);
        onSelectDate(twoDaysAgo);
      },
    },
    {
      key: 'other',
      label: t('date.other'),
      checked: customOpen || !isPreset,
      pick: () => {
        setCustomOpen(true);
      },
    },
  ];

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <StepHeader title={t('date.title')} />

      <fieldset
        aria-describedby={
          error && !customOpen && isPreset ? errorId : undefined
        }
        className="flex flex-col gap-2"
      >
        <legend className="sr-only">{t('date.title')}</legend>
        {presets.map((option) => (
          <label
            key={option.key}
            className={cn(
              'flex min-h-touch cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-body-xs text-text-primary transition-colors duration-fast ease-house has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
              option.checked ? 'bg-blue-50/70 font-medium' : 'hover:bg-surface',
            )}
          >
            <input
              type="radio"
              name={groupName}
              checked={option.checked}
              onChange={option.pick}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={cn(
                'size-4.5 shrink-0 rounded-full transition-colors duration-fast ease-house',
                option.checked
                  ? 'border-5 border-primary bg-pure-white'
                  : 'border border-grey-500 bg-pure-white',
              )}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </fieldset>

      {customOpen || !isPreset ? (
        <TextField
          type="date"
          label={t('fields.date')}
          min={earliest}
          max={today}
          value={paidOn}
          onChange={(event) => {
            onSelectDate(event.target.value);
          }}
          error={error}
          className="animate-fade-up"
        />
      ) : (
        <FieldError id={errorId} message={error} />
      )}

      <StepFooter
        onBack={onBack}
        primary={
          <Button type="submit" shape="soft">
            {tRoot('continue')}
          </Button>
        }
      />
    </form>
  );
}

/* ---------- Step 7 of 7: Confirm + Bs Amount ----------------------------- */

export function ConfirmSubStep({
  method,
  amountVes,
  amountUsd,
  rate,
  validUntil,
  origin,
  reference,
  bankCode,
  paidOn,
  amountRegistration,
  amountError,
  busy,
  failure,
  onEditMethod,
  onEditStep,
  onBack,
  onSubmit,
}: {
  method: PaymentMethod;
  amountVes: Money;
  amountUsd: Money;
  rate: string;
  validUntil: string | null;
  origin: string;
  reference: string;
  bankCode: string;
  paidOn: string;
  amountRegistration: UseFormRegisterReturn;
  amountError: string | undefined;
  busy: boolean;
  failure: string | null;
  onEditMethod: () => void;
  onEditStep: (step: ReportSubStep) => void;
  onBack: () => void;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
}) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();
  const failureId = useId();
  const bank = bankCode ? bankByCode(bankCode) : undefined;
  const validTime = validUntil ? formatTime(validUntil) : null;

  const summaryRows = [
    {
      key: 'method',
      label: t('acquire.fields.method'),
      value: t(
        method === 'MOBILE_PAYMENT'
          ? 'acquire.methods.mobile'
          : 'acquire.methods.transfer',
      ),
      onEdit: onEditMethod,
    },
    {
      key: 'origin',
      label:
        method === 'MOBILE_PAYMENT'
          ? t('acquire.fields.payerPhone')
          : t('pay.origin.accountLabel'),
      value: method === 'MOBILE_PAYMENT' ? formatNationalPhone(origin) : origin,
      onEdit: () => {
        onEditStep('origin');
      },
    },
    {
      key: 'reference',
      label: t('acquire.fields.reference'),
      value: reference,
      onEdit: () => {
        onEditStep('reference');
      },
    },
    {
      key: 'bank',
      label: t('acquire.fields.usedBank'),
      value: bank ? bankLabel(bank) : bankCode,
      onEdit: () => {
        onEditStep('bank');
      },
    },
    {
      key: 'date',
      label: t('acquire.fields.date'),
      value: formatCalendarDate(paidOn),
      onEdit: () => {
        onEditStep('date');
      },
    },
  ];

  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={onSubmit}>
      <StepHeader
        title={t('acquire.confirm.title')}
        description={t('acquire.confirm.description')}
      />

      <div className="flex flex-col gap-1 rounded-xl bg-surface p-4">
        <span className="text-body-sm text-text-secondary">
          {t('pay.amountToTransfer')}
        </span>
        <span className="text-title-lg font-bold text-text-primary tabular-nums">
          {formatBillingAmount(amountVes)}
        </span>
        <span className="text-body-sm text-text-secondary">
          {t('pay.reference', {
            usd: formatBillingAmount(amountUsd),
            rate: formatRate(rate),
          })}
        </span>
        {validTime ? (
          <span className="inline-flex items-center gap-1 text-body-sm font-medium text-warning-800">
            <Icon icon={Schedule} size={16} />
            {t('pay.validUntil', {
              time: validTime,
              hour: hourAgreement(validTime),
            })}
          </span>
        ) : null}
      </div>

      <dl className="flex flex-col divide-y divide-white-500 rounded-xl border border-white-500 px-4">
        {summaryRows.map((row) => (
          <div key={row.key} className="flex flex-col gap-0.5 py-2.5">
            <dt className="text-body-sm text-text-secondary">{row.label}</dt>
            <dd className="flex min-w-0 items-center justify-between gap-3">
              <span className="truncate text-body-md font-medium text-text-primary">
                {row.value}
              </span>
              <button
                type="button"
                aria-label={`${tRoot('edit')}: ${row.label}`}
                onClick={row.onEdit}
                className="-my-2 -mr-2 inline-flex min-h-touch shrink-0 items-center rounded-lg px-2 text-label-md text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {tRoot('edit')}
              </button>
            </dd>
          </div>
        ))}
      </dl>

      <TextField
        label={t('pay.amount.label')}
        inputMode="decimal"
        autoComplete="off"
        hint={t('pay.amount.description', {
          expected: formatBillingAmount(amountVes),
        })}
        error={amountError}
        {...amountRegistration}
      />

      <FieldError
        id={failureId}
        message={failure ?? undefined}
        className="text-center"
      />

      <StepFooter
        onBack={onBack}
        primary={
          <Button
            type="submit"
            shape="soft"
            loading={busy}
            aria-describedby={failure ? failureId : undefined}
          >
            {t('acquire.confirm.action')}
          </Button>
        }
      />
    </form>
  );
}
