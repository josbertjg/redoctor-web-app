'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import type { DraftReport } from '@/app/lib/billing/payment-draft';
import { todayInCaracas, yearsBefore } from '@/app/lib/format/date-of-birth';
import { formatBolivaresForBank, parseBolivares } from '@/app/lib/format/money';
import { phoneProblem, toInternationalPhone } from '@/app/lib/format/phone';
import {
  originMaxLength,
  originMinLength,
  paymentReportBodySchema,
  referenceMaxLength,
  referenceMinLength,
  type Money,
  type PaymentDestination,
  type PaymentMethod,
  type PaymentReportBody,
} from '@/app/lib/schemas/billing';

import { useReducedMotion } from '@/app/ui/motion';
import { moveStep } from '@/app/ui/motion/directions';
import { StepTransition } from '@/app/ui/motion/view-transitions';
import { warnMissing } from '@/app/ui/scroll-to-missing';

import { useFocusHeading } from '@/app/hooks/use-focus-heading';

import { DifferentAmountSheet } from './different-amount-sheet';
import {
  BankSubStep,
  ConfirmSubStep,
  DateSubStep,
  InstructionsSubStep,
  OriginSubStep,
  ReferenceSubStep,
  subStepNumber,
  type ReportSubStep,
} from './report-steps';

type PaymentStepProps = {
  method: PaymentMethod;
  /** The figure to transfer, in bolívares, with its dollars and the rate it was fixed at. */
  amountVes: Money;
  amountUsd: Money;
  rate: string;
  /**
   * Until when the figure holds: an attempt's, once its rate is no longer
   * the day's. A quote's has none — confirming it late re-quotes it.
   */
  validUntil: string | null;
  destination: PaymentDestination;
  /** What the form starts with: a draft's report, or the amount kept after a change. */
  initial?: DraftReport | null;
  /**
   * The amounts that need no warning (céntimos): the one asked and, after a
   * change of rate, the one a quote from before asked.
   */
  expectedAmounts: readonly number[];
  /** Pressed and on its way: busy until the page moves on. */
  busy: boolean;
  /** Why it failed, in words; null when there is nothing to add here. */
  failure: string | null;
  onChangeMethod: () => void;
  onSubStepChange?: (stepNumber: number) => void;
  onSubmit: (body: PaymentReportBody) => void;
  /** The form as it stands, for the draft. */
  onReportChange?: (report: DraftReport) => void;
};

type ReportValues = {
  reference: string;
  bankCode: string;
  /** The national phone (Pago móvil) or the account's digits (Transferencia). */
  origin: string;
  paidOn: string;
  /** The amount in bolívares as typed. */
  amount: string;
};

/** The digits alone: a reference or an account is often pasted with dashes or spaces, as the app takes it. */
const digitsOf = (value: string) => value.replace(/\D/g, '');

export function initialSubStep(initial: DraftReport | null): ReportSubStep {
  if (
    initial !== null &&
    initial.origin.trim() !== '' &&
    initial.reference.trim() !== '' &&
    initial.bankCode.trim() !== ''
  ) {
    return 'confirm';
  }
  return 'instructions';
}

export function initialWizardStepNumber(initial: DraftReport | null): number {
  return subStepNumber[initialSubStep(initial)];
}

/*
 * Steps 2 through 7 of the payment wizard (Figma `4801:809`–`4801:2020` and
 * the app's pages):
 *   2. Instructions (`Realiza el pago`)
 *   3. Origin (`¿Desde qué número pagaste?` / `¿Desde qué cuenta transferiste?`)
 *   4. Reference (`Ingresa el número de referencia`)
 *   5. Bank (`¿Qué banco usaste?`)
 *   6. Date (`¿Qué día hiciste el pago?`)
 *   7. Confirm (`Confirma los datos del pago` + Bs amount)
 */
export function PaymentStep({
  method,
  amountVes,
  amountUsd,
  rate,
  validUntil,
  destination,
  initial = null,
  expectedAmounts,
  busy,
  failure,
  onChangeMethod,
  onSubStepChange,
  onSubmit,
  onReportChange,
}: PaymentStepProps) {
  const t = useTranslations('billing');
  const tRoot = useTranslations();
  const reducedMotion = useReducedMotion();
  const stepScope = useRef<HTMLDivElement>(null);
  const [subStep, setSubStep] = useState<ReportSubStep>(() =>
    initialSubStep(initial),
  );
  const [returnToConfirm, setReturnToConfirm] = useState(false);
  const [pendingBody, setPendingBody] = useState<PaymentReportBody | null>(
    null,
  );
  // What the different-amount sheet says, kept while it closes (AGENTS.md §8.2).
  const [shownBody, setShownBody] = useState(pendingBody);
  if (pendingBody !== null && pendingBody !== shownBody) {
    setShownBody(pendingBody);
  }
  // A payment is reported almost always just made: the day opens answered.
  const [today] = useState(() => todayInCaracas());
  const earliest = yearsBefore(today, 1);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0 });
  }, [subStep]);

  const headingFocus = useFocusHeading(subStep);

  const schema = useMemo(
    () =>
      z.object({
        reference: z.string().refine(
          (value) =>
            new RegExp(
              `^\\d{${String(referenceMinLength)},${String(referenceMaxLength)}}$`,
            ).test(digitsOf(value)),
          t('acquire.reference.hintLength', {
            min: referenceMinLength,
            max: referenceMaxLength,
          }),
        ),
        bankCode: z.string().regex(/^\d{4}$/, t('acquire.bank.required')),
        origin:
          method === 'MOBILE_PAYMENT'
            ? z
                .string()
                .refine(
                  (value) => phoneProblem(value) === null,
                  tRoot('input.phoneNumber.invalidFormat'),
                )
            : z
                .string()
                .refine(
                  (value) =>
                    new RegExp(
                      `^\\d{${String(originMinLength)},${String(originMaxLength)}}$`,
                    ).test(digitsOf(value)),
                  t('pay.origin.accountTooShort', { min: originMinLength }),
                ),
        paidOn: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, t('acquire.date.invalid'))
          .refine((value) => {
            const now = todayInCaracas();
            return value <= now && value >= yearsBefore(now, 1);
          }, t('acquire.date.invalid')),
        amount: z.string().refine((value) => {
          const cents = parseBolivares(value);
          return cents !== null && cents > 0;
        }, t('pay.amount.invalid')),
      }),
    [t, tRoot, method],
  );

  const {
    register,
    handleSubmit,
    setValue,
    trigger,
    getFieldState,
    control,
    formState: { errors, dirtyFields },
  } = useForm<ReportValues>({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      reference: initial?.reference ?? '',
      bankCode: initial?.bankCode ?? '',
      origin: initial?.origin ?? '',
      paidOn: initial?.paidOn ?? today,
      amount: formatBolivaresForBank(initial?.amountVes ?? amountVes.amount),
    },
  });

  const values = useWatch({ control });
  const bankCode = values.bankCode ?? '';
  const paidOnChosen = initial?.paidOn != null || dirtyFields.paidOn === true;
  const typed = parseBolivares(values.amount ?? '');
  const reportText = JSON.stringify({
    reference: values.reference ?? '',
    bankCode,
    origin: values.origin ?? '',
    paidOn: paidOnChosen ? (values.paidOn ?? null) : null,
    amountVes: typed !== null && typed !== amountVes.amount ? typed : null,
  } satisfies DraftReport);

  useEffect(() => {
    onReportChange?.(JSON.parse(reportText) as DraftReport);
  }, [reportText, onReportChange]);

  const changeSubStep = (
    direction: 'forward' | 'back',
    next: ReportSubStep,
    editingConfirm = false,
  ) => {
    moveStep(direction, () => {
      setReturnToConfirm(editingConfirm);
      setSubStep(next);
      onSubStepChange?.(subStepNumber[next]);
    });
  };

  const goForward = (next: ReportSubStep) => {
    changeSubStep('forward', returnToConfirm ? 'confirm' : next, false);
  };

  const goBack = (previous: ReportSubStep) => {
    changeSubStep('back', returnToConfirm ? 'confirm' : previous, false);
  };

  const editFromConfirm = (target: ReportSubStep) => {
    changeSubStep('back', target, true);
  };

  const validateAndAdvance = async (
    field: keyof ReportValues,
    next: ReportSubStep,
  ) => {
    if (await trigger(field)) {
      goForward(next);
      return;
    }
    const message =
      getFieldState(field).error?.message ?? t('acquire.missingField');
    requestAnimationFrame(() => {
      const target =
        stepScope.current?.querySelector<HTMLElement>(
          '[aria-invalid="true"], [data-pay-bank-list]',
        ) ?? null;
      warnMissing(message, target, reducedMotion);
    });
  };

  const toBody = (form: ReportValues): PaymentReportBody =>
    paymentReportBodySchema.parse({
      reference: digitsOf(form.reference),
      bankCode: form.bankCode,
      origin:
        method === 'MOBILE_PAYMENT'
          ? toInternationalPhone(form.origin)
          : digitsOf(form.origin),
      paidOn: form.paidOn,
      amountVes: parseBolivares(form.amount) ?? 0,
    });

  const send = (body: PaymentReportBody) => {
    if (busy) return;
    onSubmit(body);
  };

  return (
    <div ref={headingFocus} className="contents">
      <div ref={stepScope} className="contents">
        <StepTransition step={subStep}>{renderSubStep()}</StepTransition>
      </div>

      <DifferentAmountSheet
        open={pendingBody !== null}
        onOpenChange={(open) => {
          if (!open) setPendingBody(null);
        }}
        expected={amountVes}
        reported={shownBody?.amountVes ?? 0}
        onSend={() => {
          if (pendingBody) send(pendingBody);
          setPendingBody(null);
        }}
      />
    </div>
  );

  function renderSubStep() {
    switch (subStep) {
      case 'instructions':
        return (
          <InstructionsSubStep
            method={method}
            amountVes={amountVes}
            amountUsd={amountUsd}
            rate={rate}
            validUntil={validUntil}
            destination={destination}
            onBack={onChangeMethod}
            onContinue={() => {
              goForward('origin');
            }}
          />
        );
      case 'origin':
        return (
          <OriginSubStep
            method={method}
            registration={register('origin')}
            error={errors.origin?.message}
            onBack={() => {
              goBack('instructions');
            }}
            onContinue={() => {
              void validateAndAdvance('origin', 'reference');
            }}
          />
        );
      case 'reference':
        return (
          <ReferenceSubStep
            registration={register('reference')}
            error={errors.reference?.message}
            onBack={() => {
              goBack('origin');
            }}
            onContinue={() => {
              void validateAndAdvance('reference', 'bank');
            }}
          />
        );
      case 'bank':
        return (
          <BankSubStep
            selectedCode={bankCode}
            error={errors.bankCode?.message}
            onPick={(picked) => {
              setValue('bankCode', picked.code, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }}
            onBack={() => {
              goBack('reference');
            }}
            onContinue={() => {
              void validateAndAdvance('bankCode', 'date');
            }}
          />
        );
      case 'date':
        return (
          <DateSubStep
            paidOn={values.paidOn ?? today}
            today={today}
            earliest={earliest}
            error={errors.paidOn?.message}
            onSelectDate={(date) => {
              setValue('paidOn', date, {
                shouldValidate: true,
                shouldDirty: true,
              });
            }}
            onBack={() => {
              goBack('bank');
            }}
            onContinue={() => {
              void validateAndAdvance('paidOn', 'confirm');
            }}
          />
        );
      case 'confirm':
        return (
          <ConfirmSubStep
            method={method}
            amountVes={amountVes}
            amountUsd={amountUsd}
            rate={rate}
            validUntil={validUntil}
            origin={values.origin ?? ''}
            reference={values.reference ?? ''}
            bankCode={bankCode}
            paidOn={values.paidOn ?? today}
            amountRegistration={register('amount')}
            amountError={errors.amount?.message}
            busy={busy}
            failure={failure}
            onEditMethod={onChangeMethod}
            onEditStep={editFromConfirm}
            onBack={() => {
              goBack('date');
            }}
            onSubmit={(event) => {
              event.preventDefault();
              void handleSubmit(
                (form) => {
                  const body = toBody(form);
                  if (!expectedAmounts.includes(body.amountVes)) {
                    setPendingBody(body);
                    return;
                  }
                  send(body);
                },
                (fieldErrors) => {
                  const message =
                    fieldErrors.amount?.message ?? t('acquire.missingField');
                  requestAnimationFrame(() => {
                    const target =
                      stepScope.current?.querySelector<HTMLElement>(
                        '[aria-invalid="true"]',
                      ) ?? null;
                    warnMissing(message, target, reducedMotion);
                  });
                },
              )(event);
            }}
          />
        );
    }
  }
}
