'use client';

import { useEffect, useLayoutEffect, useState } from 'react';

import CloudOff from '@material-symbols/svg-400/rounded/cloud_off.svg?svgr';
import HourglassTop from '@material-symbols/svg-400/rounded/hourglass_top.svg?svgr';
import TaskAlt from '@material-symbols/svg-400/rounded/task_alt.svg?svgr';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { track } from '@/app/lib/analytics/track';
import { failureMessageKey, isApiError } from '@/app/lib/api/errors';
import { bankByCode } from '@/app/lib/billing/banks';
import type { SessionUser } from '@/app/lib/firebase/client';
import {
  billingKeys,
  couponRejectionKey,
  invoiceQueryOptions,
  payableInvoiceQueryOptions,
  startPayment,
  subscriptionQueryOptions,
  type Confirmed,
} from '@/app/lib/queries/billing';
import {
  intentInReview,
  isPayable,
  offeredMethods,
  paymentMethods,
  type InvoiceDetail,
  type OfferedPlan,
  type PaymentMethod,
  type PaymentQuote,
  type PaymentReportBody,
  type StartedPayment,
  type Subscription,
} from '@/app/lib/schemas/billing';

import { Button } from '@/app/ui/button';
import { EmptyState } from '@/app/ui/empty-state';
import { PanelSurface } from '@/app/ui/layout/panel-surface';
import { moveStep } from '@/app/ui/motion/directions';
import { wipeScreen } from '@/app/ui/motion/screen-wipe';
import { useSkeletonHold } from '@/app/ui/motion/skeleton-hold';
import { StepTransition } from '@/app/ui/motion/view-transitions';
import { toast } from '@/app/ui/toast';

import { useFocusHeading } from '@/app/hooks/use-focus-heading';

import { CouponSheet } from './coupon-sheet';
import { InvoicePaymentStep } from './invoice-payment-step';
import { MethodStep } from './method-step';
import { PaySkeleton } from './pay-skeleton';
import { PaymentDone } from './payment-done';
import { initialWizardStepNumber, PaymentStep } from './payment-step';
import { QuoteChangedSheet } from './quote-changed-sheet';
import { useQuotedPayment, type QuotedKind } from './use-quoted-payment';
import { WizardCard, wizardTotalSteps } from './wizard-card';

import type { PaymentOutcome } from './payment-types';

/**
 * Taking a plan, upgrading to one — both on a quote, nothing created
 * until «Confirmar» (REDOC-363) —, or paying a receipt that exists: the one
 * the subscription owes, or the one its page chose (`invoiceId`).
 */
export type PayMode =
  | { kind: 'contract'; plan: OfferedPlan }
  | {
      kind: 'upgrade';
      plan: OfferedPlan;
      /** The preview's quote, as the change's page read it. */
      quote: PaymentQuote;
      acceptDiscountLoss: boolean;
    }
  | { kind: 'invoice'; subscription: Subscription; invoiceId?: string };

type PayViewProps = {
  user: SessionUser;
  mode: PayMode;
  /** To the plans, the change, or the subscription: where the person came from. */
  onBack: () => void;
  /** The flow stopped making sense here — a plan already taken, a payment in review: the subscription says it. */
  onExit: () => void;
};

type Step = 'method' | 'pay' | 'done';

/** Every read of the billing a payment leaves old: the subscription, its receipts, the balance. */
function useRefreshBilling(user: SessionUser) {
  const queryClient = useQueryClient();
  return () => {
    for (const key of [
      billingKeys.subscription(user.id),
      billingKeys.payables(user.id),
      billingKeys.invoices(user.id),
      billingKeys.balance(user.id),
    ]) {
      void queryClient.invalidateQueries({ queryKey: key });
    }
  };
}

/** The payment's end under the green wipe, the billing read again under the colour. */
function useFinish(
  user: SessionUser,
  setDone: (outcome: PaymentOutcome) => void,
) {
  const refreshBilling = useRefreshBilling(user);
  return (outcome: PaymentOutcome) => {
    void wipeScreen({
      tone: 'success',
      whileCovered: () => {
        refreshBilling();
        setDone(outcome);
      },
    });
  };
}

/*
 * The payment wizard (Figma `4799:509`–`4801:2321`, the app's seven pages):
 * centered white card on the blue panel scene with a 7-segment progress bar.
 * Its end arrives under the green wipe (AGENTS.md §8, rule 13), with the
 * billing read again under the colour.
 */
export function PayView(props: PayViewProps) {
  return props.mode.kind === 'invoice' ? (
    <InvoicePayView {...props} mode={props.mode} />
  ) : (
    <QuotedPayView
      {...props}
      kind={props.mode.kind}
      plan={props.mode.plan}
      initialQuote={props.mode.kind === 'upgrade' ? props.mode.quote : null}
      acceptDiscountLoss={
        props.mode.kind === 'upgrade' ? props.mode.acceptDiscountLoss : false
      }
    />
  );
}

function QuotedPayView({
  user,
  kind,
  plan,
  initialQuote,
  acceptDiscountLoss,
  onBack,
  onExit,
}: Omit<PayViewProps, 'mode'> & {
  kind: QuotedKind;
  plan: OfferedPlan;
  initialQuote: PaymentQuote | null;
  acceptDiscountLoss: boolean;
}) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();
  const queryClient = useQueryClient();
  const payment = useQuotedPayment({
    user,
    kind,
    plan,
    acceptDiscountLoss,
    initialQuote,
  });
  const [couponOpen, setCouponOpen] = useState(false);
  const [outcome, setOutcome] = useState<PaymentOutcome | null>(null);
  const [subStepNumber, setSubStepNumber] = useState<number | null>(null);
  const finish = useFinish(user, setOutcome);
  const { quote, fresh, coupon, step, method, exit } = payment;

  const shownStep: Step = outcome ? 'done' : step;
  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [shownStep]);
  const frame = useFocusHeading(shownStep);
  const holding = useSkeletonHold(payment.resuming);

  useEffect(() => {
    if (exit === null) return;
    if (exit === 'planUnavailable') {
      void queryClient.invalidateQueries({ queryKey: billingKeys.plans() });
      toast(t('acquire.planUnavailable'));
      onBack();
      return;
    }
    onExit();
    void queryClient
      .query({ ...subscriptionQueryOptions(user), staleTime: 0 })
      .then(({ subscription }) => {
        toast(
          subscription?.status === 'INCOMPLETE'
            ? t('acquire.otherUnpaid', { plan: subscription.plan.name })
            : t('acquire.alreadySubscribed'),
        );
      })
      .catch(() => {
        toast(t('acquire.alreadySubscribed'));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exit]);

  const onConfirmed = (
    confirmed: Confirmed,
    body: PaymentReportBody | null,
  ) => {
    if (kind === 'contract') {
      track('web_subscription_created', {
        coupon: coupon !== null,
        free: body === null,
      });
    } else {
      track('web_subscription_plan_changed', { kind: 'upgrade' });
    }
    if (body !== null && method !== null) {
      track('web_payment_reported', {
        method:
          method === 'MOBILE_PAYMENT' ? 'mobile_payment' : 'bank_transfer',
      });
      finish({
        kind: 'reported',
        method,
        amountVes: body.amountVes,
        bank: bankByCode(body.bankCode) ?? {
          code: body.bankCode,
          name: body.bankCode,
        },
        paidOn: body.paidOn,
      });
      return;
    }
    finish({
      kind: 'activated',
      planName: confirmed.subscription.plan.name || plan.name,
      couponCode: coupon?.terms.code ?? null,
    });
  };

  const confirmError = payment.confirm.error;
  const handled = new Set([
    'ERR_5125',
    'ERR_5124',
    'ERR_5126',
    'ERR_5127',
    'ERR_5074',
    'ERR_5071',
  ]);
  const failureKey = payment.requoteFailed
    ? 'billing.acquire.method.quoteError'
    : confirmError &&
        !(isApiError(confirmError) && handled.has(confirmError.code ?? ''))
      ? failureMessageKey(confirmError, 'billing.acquire.confirm.failed')
      : null;
  const failure = failureKey ? tRoot(failureKey) : null;
  const busy =
    payment.confirm.isPending || payment.confirm.isSuccess || payment.finished;

  if (outcome) {
    return (
      <div ref={frame} className="contents">
        <WizardCard
          planName={plan.name}
          currentStep={outcome.kind === 'reported' ? wizardTotalSteps : null}
          className="max-w-lg"
        >
          <PaymentDone outcome={outcome} />
        </WizardCard>
      </div>
    );
  }
  if (payment.resuming || holding) {
    return (
      <PanelSurface width="narrow" className="mx-auto rounded-2xl shadow-lg">
        <PaySkeleton />
      </PanelSurface>
    );
  }

  const quoteError = fresh.isError && quote === null ? fresh.error : null;
  const quoteFailure =
    quoteError === null ||
    (isApiError(quoteError) &&
      (quoteError.code === 'ERR_5074' || quoteError.code === 'ERR_5071'))
      ? null
      : isApiError(quoteError) &&
          (quoteError.code === 'ERR_5128' || quoteError.status === 429)
        ? {
            message: tRoot(
              failureMessageKey(
                quoteError,
                'billing.acquire.method.quoteError',
              ) ?? 'billing.acquire.method.quoteError',
            ),
            retrying: fresh.isFetching,
            onRetry: () => {
              void fresh.refetch();
            },
          }
        : {
            message:
              isApiError(quoteError) && quoteError.code === 'ERR_5085'
                ? t('pay.noRate')
                : t('acquire.method.quoteError'),
            retrying: fresh.isFetching,
            onRetry: () => {
              void fresh.refetch();
            },
          };

  const paying = step === 'pay' && quote !== null && method !== null;
  const activeStep = paying
    ? (subStepNumber ?? initialWizardStepNumber(payment.report))
    : 1;

  return (
    <div ref={frame} className="contents">
      <WizardCard
        planName={plan.name}
        currentStep={activeStep}
        onClose={onBack}
      >
        <StepTransition step={paying ? 'pay' : 'method'}>
          {paying ? (
            <PaymentStep
              method={method}
              amountVes={quote.payableVes}
              amountUsd={quote.payable}
              rate={quote.rate}
              validUntil={null}
              destination={quote.destination}
              initial={payment.report}
              expectedAmounts={[
                quote.payableVes.amount,
                ...payment.held.map((held) => held.payableVes.amount),
              ]}
              busy={busy}
              failure={failure}
              onChangeMethod={() => {
                moveStep('back', () => {
                  setSubStepNumber(null);
                  payment.setStep('method');
                });
              }}
              onSubStepChange={setSubStepNumber}
              onSubmit={(body) => {
                payment.submit(body, { onConfirmed });
              }}
              onReportChange={payment.setReport}
            />
          ) : (
            <MethodStep
              totals={
                quote !== null ? { kind: 'quote', quote } : { kind: 'quoting' }
              }
              coupon={kind === 'contract' ? coupon : null}
              methods={quote !== null ? offeredMethods(quote.destination) : []}
              free={
                quote !== null && !quote.requiresPayment
                  ? quote.balanceApplied.amount > 0 &&
                    !quote.lines.some((line) => line.type === 'DISCOUNT')
                    ? 'balance'
                    : 'coupon'
                  : null
              }
              startingMethod={null}
              activating={busy}
              noRate={null}
              quoteFailure={quoteFailure}
              failure={
                payment.couponDropped
                  ? `${t('acquire.couponDropped')} ${tRoot(payment.couponDropped)}`
                  : failure
              }
              onSelect={(chosen) => {
                if (busy || quote === null) return;
                payment.chooseMethod(chosen);
                moveStep('forward', () => {
                  setSubStepNumber(2);
                  payment.setStep('pay');
                });
              }}
              onActivateFree={() => {
                payment.submit(null, { onConfirmed });
              }}
              onCoupon={
                kind === 'contract'
                  ? () => {
                      setCouponOpen(true);
                    }
                  : null
              }
              onBack={onBack}
            />
          )}
        </StepTransition>
      </WizardCard>

      {kind === 'contract' ? (
        <CouponSheet
          open={couponOpen}
          onOpenChange={setCouponOpen}
          user={user}
          plan={plan}
          applied={coupon}
          onApply={payment.setCoupon}
          onRemove={() => {
            payment.setCoupon(null);
          }}
        />
      ) : null}
      <QuoteChangedSheet
        notice={payment.notice}
        onClose={payment.closeNotice}
      />
    </div>
  );
}

function InvoicePayView({
  user,
  mode,
  onBack,
  onExit,
}: Omit<PayViewProps, 'mode'> & {
  mode: Extract<PayMode, { kind: 'invoice' }>;
}) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();
  const refreshBilling = useRefreshBilling(user);
  const [step, setStep] = useState<Step>('method');
  const [subStepNumber, setSubStepNumber] = useState(2);
  const [payment, setPayment] = useState<{
    method: PaymentMethod;
    started: StartedPayment;
  } | null>(null);
  const [outcome, setOutcome] = useState<PaymentOutcome | null>(null);
  const finish = useFinish(user, (result) => {
    setOutcome(result);
    setStep('done');
  });

  const receiptId = mode.invoiceId ?? null;
  const receipt = useQuery({
    ...invoiceQueryOptions(user, receiptId ?? ''),
    enabled: receiptId !== null,
  });
  const owedBySubscription = useQuery(
    payableInvoiceQueryOptions(
      user,
      receiptId === null ? mode.subscription : null,
    ),
  );
  const payable = receiptId === null ? owedBySubscription : receipt;
  const holdingReceipt = useSkeletonHold(payable.isPending);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);
  const frame = useFocusHeading(step);

  const invoice: InvoiceDetail | null = payable.data ?? null;

  const planName = (() => {
    const upgrade = mode.subscription.pendingUpgrade;
    if (upgrade != null && invoice?.id === upgrade.invoiceId) {
      return upgrade.plan.name;
    }
    return invoice === null || invoice.subscriptionId === mode.subscription.id
      ? mode.subscription.plan.name
      : '';
  })();

  const start = useMutation({
    mutationFn: async (method: PaymentMethod) => {
      if (invoice === null) throw new Error('Nothing to pay');
      return { method, started: await startPayment(user, invoice.id, method) };
    },
  });

  const onStartFailed = (error: unknown) => {
    if (!isApiError(error)) return;
    if (error.code === 'ERR_5081') {
      refreshBilling();
      void payable.refetch();
    }
  };

  const startError = start.error;
  const noRate =
    isApiError(startError) && startError.code === 'ERR_5085'
      ? 'subscribed'
      : null;
  const startFailureKey =
    startError &&
    noRate === null &&
    couponRejectionKey(startError) === null &&
    !(isApiError(startError) && startError.code === 'ERR_5081')
      ? failureMessageKey(startError, 'billing.acquire.method.failed')
      : null;

  return (
    <div ref={frame} className="contents">
      {content()}
    </div>
  );

  function content() {
    if (step === 'done' && outcome) {
      return (
        <WizardCard
          planName={planName}
          currentStep={outcome.kind === 'reported' ? wizardTotalSteps : null}
          className="max-w-lg"
        >
          <PaymentDone outcome={outcome} />
        </WizardCard>
      );
    }

    if (payable.isPending || holdingReceipt) {
      return (
        <PanelSurface width="narrow" className="mx-auto rounded-2xl shadow-lg">
          <PaySkeleton />
        </PanelSurface>
      );
    }

    const missing =
      receiptId !== null &&
      payable.isLoadingError &&
      isApiError(payable.error) &&
      (payable.error.status === 404 || payable.error.status === 400);

    if (payable.isLoadingError && !missing) {
      return (
        <WizardCard planName={planName} onClose={onBack}>
          <EmptyState
            tone="error"
            headingLevel={1}
            icon={CloudOff}
            title={t('pay.loadErrorTitle')}
            description={t('pay.loadErrorDescription')}
            action={
              <Button
                shape="soft"
                loading={payable.isFetching}
                onClick={() => {
                  void payable.refetch();
                }}
              >
                {tRoot('retry')}
              </Button>
            }
          />
        </WizardCard>
      );
    }
    if (invoice === null || !isPayable(invoice)) {
      return (
        <WizardCard planName={planName} onClose={onBack}>
          <EmptyState
            headingLevel={1}
            icon={TaskAlt}
            title={t('report.nothingTitle')}
            description={t('report.nothingDescription')}
            action={
              <Button shape="soft" onClick={onBack}>
                {t('report.nothingAction')}
              </Button>
            }
          />
        </WizardCard>
      );
    }
    if (intentInReview(invoice)) {
      return (
        <WizardCard planName={planName} onClose={onBack}>
          <EmptyState
            headingLevel={1}
            icon={HourglassTop}
            title={t('pay.inReviewTitle')}
            description={t('pay.inReviewDescription')}
            action={
              <Button shape="soft" onClick={onBack}>
                {t('report.nothingAction')}
              </Button>
            }
          />
        </WizardCard>
      );
    }

    const paying = step === 'pay' && payment !== null;

    return (
      <WizardCard
        planName={planName}
        currentStep={paying ? subStepNumber : 1}
        onClose={onBack}
      >
        <StepTransition step={paying ? 'pay' : 'method'}>
          {paying ? (
            <InvoicePaymentStep
              user={user}
              invoice={invoice}
              method={payment.method}
              payment={payment.started}
              onChangeMethod={() => {
                moveStep('back', () => {
                  setStep('method');
                });
              }}
              onSubStepChange={setSubStepNumber}
              onPaymentRefreshed={(started) => {
                setPayment({ method: payment.method, started });
              }}
              onReported={finish}
              onInReview={() => {
                refreshBilling();
                onExit();
              }}
            />
          ) : (
            <MethodStep
              totals={{ kind: 'invoice', invoice }}
              coupon={null}
              methods={paymentMethods}
              free={null}
              startingMethod={start.isPending ? start.variables : null}
              activating={false}
              noRate={noRate}
              quoteFailure={null}
              failure={startFailureKey ? tRoot(startFailureKey) : null}
              onSelect={(method) => {
                if (start.isPending) return;
                start.mutate(method, {
                  onSuccess: (started) => {
                    setSubStepNumber(2);
                    moveStep('forward', () => {
                      setPayment(started);
                      setStep('pay');
                    });
                  },
                  onError: onStartFailed,
                });
              }}
              onActivateFree={() => undefined}
              onCoupon={null}
              onBack={onBack}
            />
          )}
        </StepTransition>
      </WizardCard>
    );
  }
}
