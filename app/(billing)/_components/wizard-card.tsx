'use client';

import type { ReactNode } from 'react';

import Close from '@material-symbols/svg-400/rounded/close.svg?svgr';
import CreditCard from '@material-symbols/svg-400/rounded/credit_card.svg?svgr';
import { useTranslations } from 'next-intl';

import { cn } from '@/app/lib/utils';

import { Icon } from '@/app/ui/icons';
import { StateChip } from '@/app/ui/state-chip';

export const wizardTotalSteps = 7;

type WizardCardProps = {
  planName?: string | undefined;
  /** Current step 1..7; null hides the segmented bar (free activation, empty/error states). */
  currentStep?: number | null | undefined;
  /** Closes the wizard back to where the specialist came from. */
  onClose?: (() => void) | undefined;
  className?: string | undefined;
  children: ReactNode;
};

/*
 * The centered white payment wizard card over the blue panel scene (Figma
 * `4799:509`–`4801:2321`): card icon + «Pagar» + «Plan …» badge + close `×`,
 * and the 7-segment progress bar tracking the payment's steps.
 */
export function WizardCard({
  planName,
  currentStep = null,
  onClose,
  className,
  children,
}: WizardCardProps) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();

  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-2xl flex-col gap-5 rounded-2xl bg-pure-white p-5 shadow-lg sm:gap-6 sm:p-8 lg:mt-6',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2">
            <Icon
              icon={CreditCard}
              size={24}
              className="shrink-0 text-primary"
            />
            <span className="text-subtitle-m font-semibold text-text-primary sm:text-subtitle-l">
              {t('acquire.title')}
            </span>
          </span>
          {planName ? (
            <StateChip tone="info">
              {t('acquire.planBadge', { plan: planName })}
            </StateChip>
          ) : null}
        </div>
        {onClose ? (
          <button
            type="button"
            aria-label={tRoot('close')}
            onClick={onClose}
            className="-mr-2 inline-flex min-h-touch min-w-touch shrink-0 items-center justify-center rounded-full text-grey-500 transition-colors duration-fast ease-house outline-none hover:bg-surface-variant hover:text-text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Icon icon={Close} size={20} />
          </button>
        ) : null}
      </div>

      {currentStep !== null ? (
        <div
          role="progressbar"
          aria-label={t('acquire.step', {
            current: currentStep,
            total: wizardTotalSteps,
          })}
          aria-valuemin={1}
          aria-valuemax={wizardTotalSteps}
          aria-valuenow={currentStep}
          className="grid grid-cols-7 gap-1.5 sm:gap-2"
        >
          {Array.from({ length: wizardTotalSteps }, (_, index) => (
            <span
              key={index}
              className={cn(
                'h-1.5 rounded-xs transition-colors duration-base ease-house',
                index < currentStep ? 'bg-primary' : 'bg-grey-200',
              )}
            />
          ))}
        </div>
      ) : null}

      {children}
    </div>
  );
}
