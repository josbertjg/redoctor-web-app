import type {
  balanceMovementSchema,
  billingAccountResponseSchema,
  checkoutQuoteViewSchema,
  couponSchema,
  invoiceDetailResponseSchema,
  invoiceSchema,
  landingPlanSchema,
  paymentIntentSchema,
  paymentMethodSchema,
  planSchema,
  savedCouponSchema,
  startedPaymentSchema,
  subscriptionSchema,
} from '@/app/lib/schemas/billing';

import type { z } from 'zod';

/* As the API sends them: the contract's fields, plus the ones the web drops. */
export type PlanPayload = z.input<typeof planSchema> & Record<string, unknown>;
export type LandingPlanPayload = z.input<typeof landingPlanSchema> &
  Record<string, unknown>;
export type SubscriptionPayload = z.input<typeof subscriptionSchema> &
  Record<string, unknown>;
export type InvoicePayload = z.input<typeof invoiceSchema> &
  Record<string, unknown>;
export type IntentPayload = z.input<typeof paymentIntentSchema> &
  Record<string, unknown>;
export type InvoiceDetailPayload = z.input<
  typeof invoiceDetailResponseSchema
>['invoice'] &
  Record<string, unknown>;
export type StartedPaymentPayload = z.input<typeof startedPaymentSchema>;
export type CheckoutQuotePayload = z.input<typeof checkoutQuoteViewSchema>;
export type CouponPayload = z.input<typeof couponSchema> &
  Record<string, unknown>;
export type SavedCouponPayload = z.input<typeof savedCouponSchema>;
export type BalanceMovementPayload = z.input<typeof balanceMovementSchema> &
  Record<string, unknown>;
export type BillingAccountPayload = z.input<
  typeof billingAccountResponseSchema
>['account'] &
  Record<string, unknown>;
type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const planIds = {
  essential: '0a0a0a0a-0a0a-4a0a-8a0a-0a0a0a0a0a0a',
  professional: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b',
  corporate: '0c0c0c0c-0c0c-4c0c-8c0c-0c0c0c0c0c0c',
  /** No longer offered: the API refuses it (ERR_5074). */
  archived: '0d0d0d0d-0d0d-4d0d-8d0d-0d0d0d0d0d0d',
} as const;

export const subscriptionIds = {
  current: '1a1a1a1a-1a1a-4a1a-8a1a-1a1a1a1a1a1a',
} as const;

export const invoiceIds = {
  /** The first receipt of an unpaid subscription. */
  unpaid: '2a2a2a2a-2a2a-4a2a-8a2a-2a2a2a2a2a2a',
  /** The difference of an upgrade. */
  upgrade: '2b2b2b2b-2b2b-4b2b-8b2b-2b2b2b2b2b2b',
  /** Starting its payment finds no rate of the day (ERR_5085). */
  noRate: '2c2c2c2c-2c2c-4c2c-8c2c-2c2c2c2c2c2c',
} as const;

export const intentIds = {
  fresh: '3a3a3a3a-3a3a-4a3a-8a3a-3a3a3a3a3a3a',
  /** Its amount in bolívares expired: reporting it answers ERR_5083. */
  expired: '3b3b3b3b-3b3b-4b3b-8b3b-3b3b3b3b3b3b',
  /** Already reported, by someone else: ERR_5084. */
  inReview: '3c3c3c3c-3c3c-4c3c-8c3c-3c3c3c3c3c3c',
  rejected: '3d3d3d3d-3d3d-4d3d-8d3d-3d3d3d3d3d3d',
} as const;

export const couponCodes = {
  /** 20 % off the first month, every plan. */
  twentyOff: 'REDOCTOR20',
  /** The whole first month: the plan activates without paying. */
  free: 'GRATIS100',
  /** Only for the professional plan (PLAN_NOT_ELIGIBLE elsewhere). */
  professionalOnly: 'SOLOPRO',
  expired: 'VENCIDO',
} as const;

export const savedCouponId = '4a4a4a4a-4a4a-4a4a-8a4a-4a4a4a4a4a4a';

export const usd = (amount: number) => ({ amount, currency: 'USD' as const });
export const ves = (amount: number) => ({ amount, currency: 'VES' as const });

/** An instant some hours from now, as the API writes it. */
export const hoursFromNow = (hours: number) =>
  new Date(Date.now() + hours * 3_600_000).toISOString();

export const periodStart = '2026-10-12T04:00:00.000Z';
export const periodEnd = '2026-11-12T03:59:59.999Z';

export function buildPlans(): PlanPayload[] {
  return [
    {
      id: planIds.professional,
      slug: 'profesional',
      name: 'Profesional',
      description: 'Para consultas en varias sedes.',
      maxActiveClinics: 3,
      canExportReports: true,
      status: 'ACTIVE',
      price: {
        id: 'price-professional',
        amount: usd(3000),
        status: 'ACTIVE',
      },
    },
    {
      id: planIds.essential,
      slug: 'esencial',
      name: 'Esencial',
      description: 'Para empezar con un consultorio.',
      maxActiveClinics: 1,
      canExportReports: false,
      status: 'ACTIVE',
      price: {
        id: 'price-essential',
        amount: usd(1500),
        status: 'ACTIVE',
      },
    },
    {
      id: planIds.corporate,
      slug: 'corporativo',
      name: 'Corporativo',
      description: null,
      maxActiveClinics: null,
      canExportReports: true,
      status: 'ACTIVE',
      price: {
        id: 'price-corporate',
        amount: usd(6000),
        status: 'ACTIVE',
      },
    },
    {
      id: planIds.archived,
      slug: 'antiguo',
      name: 'Antiguo',
      description: null,
      maxActiveClinics: 2,
      canExportReports: false,
      status: 'ARCHIVED',
      price: null,
    },
  ];
}

/** Public plans returned by `GET /billing/landing/plans` (no session, no slug). */
export function buildLandingPlans(): LandingPlanPayload[] {
  return [
    {
      id: planIds.essential,
      name: 'Esencial',
      description: 'Para empezar con tu perfil verificado y un consultorio',
      price: usd(2999),
      maxActiveClinics: 1,
      canExportReports: false,
    },
    {
      id: planIds.professional,
      name: 'Profesional',
      description:
        'Para especialistas que atienden en más de 1 consultorio y necesitan un mayor control administrativo',
      price: usd(3999),
      maxActiveClinics: 3,
      canExportReports: false,
    },
  ];
}

/** An unpaid subscription to the professional plan, 60 h left to pay it. */
export function buildSubscription(
  overrides: Partial<SubscriptionPayload> = {},
): SubscriptionPayload {
  return {
    id: subscriptionIds.current,
    status: 'INCOMPLETE',
    plan: {
      id: planIds.professional,
      slug: 'profesional',
      name: 'Profesional',
    },
    price: usd(3000),
    currentPeriod: { start: periodStart, end: periodEnd },
    cancelAtPeriodEnd: false,
    endsAt: null,
    scheduledChange: null,
    pendingUpgrade: null,
    incompleteExpiresAt: hoursFromNow(60),
    graceEndsAt: null,
    discount: null,
    courtesy: null,
    createdAt: '2026-10-12T12:00:00.000Z',
    ...overrides,
  };
}

/** The first receipt of that subscription: $ 30, nothing paid. */
export function buildInvoice(
  overrides: Partial<InvoicePayload> = {},
): InvoicePayload {
  return {
    id: invoiceIds.unpaid,
    number: 'R-2026-000123',
    kind: 'SUBSCRIPTION_CYCLE',
    status: 'OPEN',
    subscriptionId: subscriptionIds.current,
    periodStart,
    periodEnd,
    dueAt: '2026-10-12T12:00:00.000Z',
    total: usd(3000),
    paid: usd(0),
    credited: usd(0),
    balanceApplied: usd(0),
    pending: usd(3000),
    lines: [
      {
        type: 'PLAN',
        description: 'Plan Profesional · 12 oct – 11 nov 2026',
        amount: usd(3000),
      },
    ],
    billingData: {
      legalName: 'Luis Gómez',
      documentType: 'V',
      documentNumber: '12345678',
    },
    notice: 'Recibo interno. No es un documento fiscal.',
    paidAt: null,
    voidedAt: null,
    createdAt: '2026-10-12T12:00:00.000Z',
    ...overrides,
  };
}

/**
 * The receipt of an upgrade from the essential plan ($ 15) to the
 * professional one ($ 30) on 14 October: the new plan for the days left,
 * less what the essential plan leaves unused.
 */
export function buildProrationInvoice(
  overrides: Partial<InvoicePayload> = {},
): InvoicePayload {
  return buildInvoice({
    id: invoiceIds.upgrade,
    number: 'R-2026-000124',
    kind: 'PRORATION',
    total: usd(1355),
    pending: usd(1355),
    lines: [
      {
        type: 'PRORATION_CHARGE',
        description: 'Plan Profesional · 14 oct – 11 nov 2026',
        amount: usd(2710),
      },
      {
        type: 'PRORATION_CREDIT',
        description: 'Tiempo sin usar del plan Esencial',
        amount: usd(-1355),
      },
    ],
    ...overrides,
  });
}

/** An attempt to pay that receipt: $ 30 are Bs 1.198,39 at the day's rate. */
export function buildIntent(
  overrides: Partial<IntentPayload> = {},
): IntentPayload {
  return {
    id: intentIds.fresh,
    invoiceId: invoiceIds.unpaid,
    method: 'MOBILE_PAYMENT',
    amountUsd: usd(3000),
    amountVes: ves(119839),
    rate: '39.94633333',
    expiresAt: hoursFromNow(2),
    status: 'REQUIRES_ACTION',
    reported: null,
    failureReason: null,
    createdAt: new Date().toISOString(),
    ...overrides,
  };
}

/** What the specialist declared, as the API echoes it. */
export function buildReported(amountVes = 119839) {
  return {
    reference: '00123456',
    bankCode: '0134',
    origin: '+584141234567',
    paidOn: '2026-10-12',
    amount: ves(amountVes),
    reportedAt: new Date().toISOString(),
  };
}

export function buildInvoiceDetail(
  invoice: InvoicePayload = buildInvoice(),
  intents: IntentPayload[] = [],
): InvoiceDetailPayload {
  return { ...invoice, intents, allocations: [], adjustments: [] };
}

/** The day's rate the handlers quote at: $ 30 are Bs 1.198,39. */
export const rate = '39.94633333';

/** Bolívares for an amount in cents at the day's rate, as the API rounds them. */
export const toVes = (cents: number) => Math.round(cents * Number(rate));

export const destination: StartedPaymentPayload['destination'] = {
  mobilePayment: {
    phone: '04141234567',
    bankCode: '0102',
    bankName: 'Banco de Venezuela',
    document: 'J-123456789',
  },
  bankTransfer: {
    account: '01020123456789012345',
    bankCode: '0102',
    bankName: 'Banco de Venezuela',
    holder: 'Redoctor C.A.',
    document: 'J-123456789',
    accountType: 'CORRIENTE',
  },
};

export function buildStartedPayment(
  method: PaymentMethod,
  overrides: Partial<IntentPayload> = {},
): StartedPaymentPayload {
  return { intent: buildIntent({ method, ...overrides }), destination };
}

export function buildCoupon(
  overrides: Partial<CouponPayload> = {},
): CouponPayload {
  return {
    code: couponCodes.twentyOff,
    name: 'Bienvenida 2026',
    discountType: 'PERCENT',
    percentOff: 20,
    amountOff: null,
    duration: 'ONCE',
    durationMonths: null,
    planIds: [],
    expiresAt: null,
    personal: false,
    ...overrides,
  };
}

/** The coupons the handlers know, by code. */
export const knownCoupons: Readonly<Record<string, CouponPayload>> = {
  [couponCodes.twentyOff]: buildCoupon(),
  [couponCodes.free]: buildCoupon({
    code: couponCodes.free,
    name: 'Primer mes gratis',
    percentOff: 100,
  }),
  [couponCodes.professionalOnly]: buildCoupon({
    code: couponCodes.professionalOnly,
    name: 'Solo Profesional',
    discountType: 'AMOUNT',
    percentOff: null,
    amountOff: usd(500),
    duration: 'REPEATING',
    durationMonths: 3,
    planIds: [planIds.professional],
    personal: true,
  }),
};

export function buildSavedCoupons(): SavedCouponPayload[] {
  return [
    {
      ...knownCoupons[couponCodes.professionalOnly],
      savedCouponId,
      state: 'AVAILABLE',
      savedAt: '2026-10-01T12:00:00.000Z',
    } as SavedCouponPayload,
  ];
}

/** A receipt already paid: the month before, approved in full. */
export function buildPaidInvoice(
  overrides: Partial<InvoicePayload> = {},
): InvoicePayload {
  return buildInvoice({
    id: '2d2d2d2d-2d2d-4d2d-8d2d-2d2d2d2d2d2d',
    number: 'R-2026-000101',
    status: 'PAID',
    periodStart: '2026-09-12T04:00:00.000Z',
    periodEnd: '2026-10-12T03:59:59.999Z',
    paid: usd(3000),
    pending: usd(0),
    lines: [
      {
        type: 'PLAN',
        description: 'Plan Profesional · 12 sept – 11 oct 2026',
        amount: usd(3000),
      },
    ],
    paidAt: '2026-09-13T15:00:00.000Z',
    ...overrides,
  });
}

/** A movement of the balance: $ 5 paid over on that receipt. */
export function buildBalanceMovement(
  overrides: Partial<BalanceMovementPayload> = {},
): BalanceMovementPayload {
  return {
    id: '5a5a5a5a-5a5a-4a5a-8a5a-5a5a5a5a5a5a',
    type: 'CREDIT',
    amount: usd(500),
    source: 'PAYMENT_EXCESS',
    label: 'Pagaste de más',
    reason: null,
    invoiceId: '2d2d2d2d-2d2d-4d2d-8d2d-2d2d2d2d2d2d',
    paymentId: null,
    balanceAfter: usd(500),
    createdAt: '2026-09-13T15:00:00.000Z',
    ...overrides,
  };
}

/** Whom the receipts are issued to, as the API creates it. */
export function buildBillingAccount(
  overrides: Partial<BillingAccountPayload> = {},
): BillingAccountPayload {
  return {
    id: '6a6a6a6a-6a6a-4a6a-8a6a-6a6a6a6a6a6a',
    specialistId: 'specialist-1',
    legalName: 'Luis Gómez',
    documentType: 'V',
    documentNumber: '12345678',
    email: 'facturas@example.com',
    status: 'ACTIVE',
    ...overrides,
  };
}

/**
 * A quote's id the handlers can read back: the plan and the coupon it was
 * made with (the API keeps them on its side; here they ride in the id).
 */
export function quoteIdFor(planId: string, coupon: string | null, version = 1) {
  return `quote:${planId}:${coupon ?? 'none'}:${String(version)}`;
}

export function parseQuoteId(
  id: string,
): { planId: string; coupon: string | null; version: number } | null {
  const match = /^quote:([^:]+):([^:]+):(\d+)$/.exec(id);
  if (!match?.[1] || !match[2] || !match[3]) return null;
  return {
    planId: match[1],
    coupon: match[2] === 'none' ? null : match[2],
    version: Number(match[3]),
  };
}

/** `POST /billing/me/checkout/quote` for a plan, its discount and the balance it uses. */
export function buildCheckoutQuote({
  plan,
  coupon = null,
  discount = 0,
  balance = 0,
  version = 1,
  quoteRate = rate,
  destinationOverride = destination,
}: {
  plan: { id: string; slug: string; name: string; price: number };
  coupon?: string | null;
  discount?: number;
  balance?: number;
  version?: number;
  quoteRate?: string;
  destinationOverride?: CheckoutQuotePayload['destination'];
}): CheckoutQuotePayload {
  const total = plan.price - discount;
  const applied = Math.min(balance, total);
  const payable = total - applied;
  return {
    quote: {
      id: quoteIdFor(plan.id, coupon, version),
      rate: quoteRate,
      rateDate: '2026-11-02',
      expiresAt: hoursFromNow(72),
    },
    plan: { id: plan.id, slug: plan.slug, name: plan.name },
    lines: [
      {
        type: 'PLAN',
        description: `Plan ${plan.name} · 2 nov – 1 dic 2026`,
        amount: usd(plan.price),
      },
      ...(discount > 0
        ? [
            {
              type: 'DISCOUNT',
              description: `Cupón ${coupon ?? ''}`,
              amount: usd(-discount),
            },
          ]
        : []),
    ],
    balanceApplied: usd(applied),
    totalUsd: usd(total),
    payableUsd: usd(payable),
    totalVes: ves(Math.round(payable * Number(quoteRate))),
    requiresPayment: payable > 0,
    destination: destinationOverride,
  };
}

/** Redoctor's support lines, as an admin filled them (fake numbers). */
export function buildSupportContact(
  overrides: {
    supportCallPhones?: { label: string; phone: string }[];
    supportWhatsappPhones?: { label: string; phone: string }[];
  } = {},
) {
  return {
    supportCallPhones: [{ label: 'General', phone: '+58 414 0000001' }],
    supportWhatsappPhones: [{ label: 'Redoctor', phone: '+58 424 0000002' }],
    ...overrides,
  };
}
