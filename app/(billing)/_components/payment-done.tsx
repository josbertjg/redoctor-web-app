'use client';

import { useState } from 'react';

import Image from 'next/image';
import Link from 'next/link';

import { useTranslations } from 'next-intl';

import { bankLabel } from '@/app/lib/billing/banks';
import { formatCalendarDate } from '@/app/lib/format/dates';
import { formatBillingAmount } from '@/app/lib/format/money';
import { routes } from '@/app/lib/routes';

import { Button } from '@/app/ui/button';
import { Sheet } from '@/app/ui/sheet';
import { SupportLinks } from '@/app/ui/support/support-links';

import { useSupportChannels } from '@/app/hooks/use-support-channels';

import type { PaymentOutcome } from './payment-types';

/*
 * The close of the flow (Figma `4801:2321`, the app's PaymentDonePage). A
 * reported payment is **in review** — it activates nothing by itself — while
 * a 100 % coupon activates the plan at once. «Ese no es el pago» opens a
 * help sheet with official support channels and a link to «Mi suscripción»
 * (an `IN_REVIEW` intent cannot be cancelled through the API).
 */
export function PaymentDone({ outcome }: { outcome: PaymentOutcome }) {
  const t = useTranslations('billing.acquire');
  const tBilling = useTranslations('billing');
  const [helpOpen, setHelpOpen] = useState(false);
  const channels = useSupportChannels(tBilling('pay.supportMessage'));

  const summaryItems =
    outcome.kind === 'reported'
      ? [
          {
            key: 'amount',
            label: t('fields.amount'),
            value: formatBillingAmount({
              amount: outcome.amountVes,
              currency: 'VES',
            }),
          },
          {
            key: 'bank',
            label: t('fields.usedBank'),
            value: bankLabel(outcome.bank),
          },
          {
            key: 'method',
            label: t('fields.method'),
            value: t(
              outcome.method === 'MOBILE_PAYMENT'
                ? 'methods.mobile'
                : 'methods.transfer',
            ),
          },
          {
            key: 'date',
            label: t('fields.date'),
            value: formatCalendarDate(outcome.paidOn),
          },
        ]
      : [];

  return (
    <div className="flex w-full animate-fade-up flex-col items-center gap-6 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-headline-sm font-bold text-text-primary sm:text-title-xl">
          {outcome.kind === 'reported'
            ? t('done.pendingTitle')
            : t('done.activatedTitle')}
        </h1>
        <p className="text-body-md text-text-secondary">
          {outcome.kind === 'reported'
            ? t('done.pendingDescription')
            : t('done.activatedDescription', {
                code: outcome.couponCode ?? '',
                plan: outcome.planName,
              })}
        </p>
      </div>

      {outcome.kind === 'reported' ? (
        <Image
          src="/illustrations/verifying-payment.svg"
          alt=""
          width={158}
          height={176}
          className="h-44 w-auto"
        />
      ) : (
        <Image
          src="/illustrations/plan-activated.svg"
          alt=""
          width={339}
          height={152}
          className="h-36 w-auto"
        />
      )}

      {summaryItems.length > 0 ? (
        <dl className="grid w-full grid-cols-1 gap-4 rounded-xl bg-surface p-4 text-left sm:grid-cols-2">
          {summaryItems.map((item) => (
            <div key={item.key} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-body-xs font-semibold text-text-primary">
                {item.label}
              </dt>
              <dd className="text-body-xs wrap-break-word text-text-secondary">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      <div className="flex w-full flex-col gap-2.5">
        <Button asChild block shape="soft">
          <Link href={routes.specialistHome()}>{t('done.goHome')}</Link>
        </Button>
        {outcome.kind === 'reported' ? (
          <Button
            type="button"
            variant="white"
            block
            shape="soft"
            onClick={() => {
              setHelpOpen(true);
            }}
          >
            {t('done.wrongPayment')}
          </Button>
        ) : null}
      </div>

      {outcome.kind === 'reported' ? (
        <Sheet
          open={helpOpen}
          onOpenChange={setHelpOpen}
          title={t('done.wrongPaymentTitle')}
          footer={
            <Button asChild variant="white" block shape="soft">
              <Link href={routes.subscription()}>
                {tBilling('payPage.upToDate.action')}
              </Link>
            </Button>
          }
        >
          <div className="flex flex-col gap-4">
            <p className="text-body-md text-text-secondary">
              {t('done.wrongPaymentDescription')}
            </p>
            <SupportLinks channels={channels} headingLevel={null} />
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
