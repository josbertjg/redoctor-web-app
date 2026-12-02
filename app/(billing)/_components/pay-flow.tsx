'use client';

import { useLayoutEffect, useState, type ReactNode } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import TaskAlt from '@material-symbols/svg-400/rounded/task_alt.svg?svgr';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { SessionUser } from '@/app/lib/firebase/client';
import {
  payableInvoiceQueryOptions,
  subscriptionQueryOptions,
} from '@/app/lib/queries/billing';
import { routes } from '@/app/lib/routes';
import {
  canChangePlan,
  hasEnded,
  mayOwe,
  type Subscription,
} from '@/app/lib/schemas/billing';

import { Button } from '@/app/ui/button';
import { EmptyState } from '@/app/ui/empty-state';
import { PanelSurface } from '@/app/ui/layout/panel-surface';
import { moveStep } from '@/app/ui/motion/directions';
import { useSkeletonHold } from '@/app/ui/motion/skeleton-hold';
import { StepTransition } from '@/app/ui/motion/view-transitions';

import { useFocusHeading } from '@/app/hooks/use-focus-heading';
import { useSession } from '@/app/hooks/use-session';

import { ChangePlanView } from './change-plan-view';
import { PaySkeleton } from './pay-skeleton';
import { PayView, type PayMode } from './pay-view';
import { PlansView } from './plans-view';
import { SubscriptionLoadError } from './subscription-load-error';

/** Where the way back of a view leads. */
type Back =
  /** The plans, to take one. */
  | { kind: 'plans' }
  /** The change it came from (an upgrade's payment). */
  | { kind: 'change'; planSlug: string; fromPlans: boolean }
  /** Where the person came from: «Mi suscripción», or a receipt's page. */
  | { kind: 'origin' };

type View =
  /** `changing`: from the plan in force, marked; else to take one. */
  | { kind: 'plans'; changing: boolean }
  | { kind: 'change'; planSlug: string; fromPlans: boolean }
  | { kind: 'pay'; mode: PayMode; back: Back }
  | { kind: 'upToDate' };

/**
 * What a link asks the page for: a plan to change to (`?plan=`), the plans
 * (`?view=plans`), or one receipt to pay, from its page (`?invoice=`).
 */
export type PayRequest = {
  plan: string | null;
  plans: boolean;
  invoice: string | null;
};

/**
 * Where the page starts, from where the plan stands and what the link
 * asks for; null while that is not known.
 */
function startingView(
  subscription: Subscription | null,
  payable: { isLoading: boolean; hasInvoice: boolean },
  request: PayRequest,
): View | null {
  // No plan, one that expired unpaid, or one cancelled: the plans, to take one.
  if (
    subscription === null ||
    subscription.status === 'INCOMPLETE_EXPIRED' ||
    subscription.status === 'CANCELED'
  ) {
    return { kind: 'plans', changing: false };
  }
  // A receipt chosen on its page: that one, whatever else is owed.
  if (request.invoice !== null) {
    return {
      kind: 'pay',
      mode: { kind: 'invoice', subscription, invoiceId: request.invoice },
      back: { kind: 'origin' },
    };
  }
  // What is owed comes first: the API changes no plan with debt.
  if (mayOwe(subscription)) {
    if (payable.isLoading) return null;
    if (payable.hasInvoice) {
      return {
        kind: 'pay',
        mode: { kind: 'invoice', subscription },
        back: { kind: 'origin' },
      };
    }
  }
  // Another plan asked for (a feature this one lacks): the change to it,
  // when the plan can change (the app's rule).
  if (
    request.plan !== null &&
    request.plan !== subscription.plan.slug &&
    request.plan !== subscription.plan.id &&
    canChangePlan(subscription)
  ) {
    return { kind: 'change', planSlug: request.plan, fromPlans: false };
  }
  // «Cambiar de plan»: the plans, the one in force marked.
  if (request.plans) return { kind: 'plans', changing: true };
  return { kind: 'upToDate' };
}

function NarrowCard({ children }: { children: ReactNode }) {
  return (
    <PanelSurface
      width="narrow"
      className="mx-auto rounded-2xl shadow-lg sm:p-8"
    >
      {children}
    </PanelSurface>
  );
}

/*
 * `/pay` (M13, apart from «Mi suscripción» since 2026-10-13): paying,
 * choosing a plan and changing it, centered over the blue panel scene.
 * The app never opens this page (AGENTS.md §6): a link to pay reaches the
 * web even on a phone where the app is installed.
 */
export function PayFlow({ request }: { request: PayRequest }) {
  const { user } = useSession();
  if (user === null) {
    return (
      <NarrowCard>
        <PaySkeleton />
      </NarrowCard>
    );
  }
  return <SpecialistPayment user={user} request={request} />;
}

function SpecialistPayment({
  user,
  request,
}: {
  user: SessionUser;
  request: PayRequest;
}) {
  const t = useTranslations('billing');
  const router = useRouter();
  const current = useQuery(subscriptionQueryOptions(user));
  const subscription = current.data?.subscription ?? null;
  const payable = useQuery(payableInvoiceQueryOptions(user, subscription));
  const [view, setView] = useState<View | null>(null);

  if (view === null && current.isSuccess && !payable.isError) {
    const start = startingView(
      subscription,
      { isLoading: payable.isLoading, hasInvoice: payable.data != null },
      request,
    );
    if (start !== null) setView(start);
  }

  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [view?.kind]);
  const holding = useSkeletonHold(view === null);
  const shown = view === null || holding ? null : view;
  const frame = useFocusHeading(shown?.kind ?? 'loading');

  const toSubscription = () => {
    router.push(routes.subscription());
  };
  const toOrigin =
    request.invoice === null
      ? toSubscription
      : () => {
          router.push(routes.subscriptionInvoice(request.invoice ?? ''));
        };

  return (
    <div ref={frame} className="contents">
      <StepTransition step={shown?.kind ?? 'loading'}>
        {content()}
      </StepTransition>
    </div>
  );

  function content() {
    if (view === null) {
      if (current.isLoadingError) {
        return (
          <NarrowCard>
            <SubscriptionLoadError
              error={current.error}
              retrying={current.isFetching}
              onRetry={() => {
                void current.refetch();
              }}
            />
          </NarrowCard>
        );
      }
      if (payable.isError) {
        return (
          <NarrowCard>
            <SubscriptionLoadError
              error={payable.error}
              retrying={payable.isFetching}
              onRetry={() => {
                void payable.refetch();
              }}
            />
          </NarrowCard>
        );
      }
      return (
        <NarrowCard>
          <PaySkeleton />
        </NarrowCard>
      );
    }
    if (holding) {
      return (
        <NarrowCard>
          <PaySkeleton />
        </NarrowCard>
      );
    }

    switch (view.kind) {
      case 'plans':
        return (
          <NarrowCard>
            <PlansView
              user={user}
              current={
                view.changing &&
                subscription !== null &&
                !hasEnded(subscription)
                  ? subscription
                  : null
              }
              preferredSlug={request.plan}
              onSelect={(plan) => {
                moveStep('forward', () => {
                  setView(
                    view.changing
                      ? { kind: 'change', planSlug: plan.slug, fromPlans: true }
                      : {
                          kind: 'pay',
                          mode: { kind: 'contract', plan },
                          back: { kind: 'plans' },
                        },
                  );
                });
              }}
              onBack={toSubscription}
            />
          </NarrowCard>
        );
      case 'change':
        return subscription === null ? (
          <NarrowCard>
            <PaySkeleton />
          </NarrowCard>
        ) : (
          <NarrowCard>
            <ChangePlanView
              user={user}
              subscription={subscription}
              planSlug={view.planSlug}
              backToPlans={view.fromPlans}
              onPay={(upgrade) => {
                moveStep('forward', () => {
                  setView({
                    kind: 'pay',
                    mode: { kind: 'upgrade', ...upgrade },
                    back: {
                      kind: 'change',
                      planSlug: view.planSlug,
                      fromPlans: view.fromPlans,
                    },
                  });
                });
              }}
              onBack={
                view.fromPlans
                  ? () => {
                      moveStep('back', () => {
                        setView({ kind: 'plans', changing: true });
                      });
                    }
                  : toSubscription
              }
              onKeep={toSubscription}
            />
          </NarrowCard>
        );
      case 'pay': {
        const back = view.back;
        return (
          <PayView
            user={user}
            mode={view.mode}
            onBack={
              back.kind === 'origin'
                ? toOrigin
                : () => {
                    moveStep('back', () => {
                      setView(
                        back.kind === 'plans'
                          ? { kind: 'plans', changing: false }
                          : {
                              kind: 'change',
                              planSlug: back.planSlug,
                              fromPlans: back.fromPlans,
                            },
                      );
                    });
                  }
            }
            onExit={toOrigin}
          />
        );
      }
      case 'upToDate':
        return (
          <NarrowCard>
            <EmptyState
              headingLevel={1}
              icon={TaskAlt}
              title={t('payPage.upToDate.title')}
              description={t('payPage.upToDate.description')}
              action={
                <>
                  <Button asChild shape="soft">
                    <Link href={routes.subscription()}>
                      {t('payPage.upToDate.action')}
                    </Link>
                  </Button>
                  {subscription !== null && canChangePlan(subscription) ? (
                    <Button
                      variant="white"
                      shape="soft"
                      onClick={() => {
                        moveStep('forward', () => {
                          setView({ kind: 'plans', changing: true });
                        });
                      }}
                    >
                      {t('mySubscription.changePlan.title')}
                    </Button>
                  ) : null}
                </>
              }
            />
          </NarrowCard>
        );
    }
  }
}
