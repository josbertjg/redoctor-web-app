import 'server-only';

import { apiFetch } from '../api/client';
import {
  landingPlansResponseSchema,
  type LandingPlan,
} from '../schemas/billing';

/*
 * The public plans the landing offers (M9): `GET /billing/landing/plans`
 * read on the server, with no session, for every visitor. Private endpoints
 * (`/billing/plans`, etc.) stay exclusively for authenticated specialist
 * flows (`/panel/*`, `/pay`).
 *
 * The Data Cache keeps a 200 for five minutes (`plansTag`); a 404 (while an
 * environment's API has not deployed the route yet) or 429 is never cached,
 * so the moment the API publishes the endpoint the landing reflects the live
 * plans automatically without redeploying the web.
 */

export const plansTag = 'plans';

/** The plans change when the admin edits one: five minutes. */
const PLANS_REVALIDATE_SECONDS = 300;

/** The landing's wait for the plans: short, once. */
const PLANS_TIMEOUT_MS = 4000;

export type LandingPlans =
  /** The public plans on offer, the cheapest first. */
  | { status: 'offered'; plans: LandingPlan[] }
  /** The API could not answer yet: the landing says so cleanly. */
  | { status: 'unavailable' };

export async function getLandingPlans(): Promise<LandingPlans> {
  try {
    const { plans } = await apiFetch({
      path: '/billing/landing/plans',
      schema: landingPlansResponseSchema,
      next: { revalidate: PLANS_REVALIDATE_SECONDS, tags: [plansTag] },
      timeoutMs: PLANS_TIMEOUT_MS,
      maxRetries: 0,
      // While an environment's API has not deployed the route yet (404) or
      // rate-limits a burst (429), treat it as expected rather than a crash.
      expected: (error) => error.status === 404 || error.status === 429,
    });
    const sorted = [...plans].sort((a, b) => a.price.amount - b.price.amount);
    return { status: 'offered', plans: sorted };
  } catch {
    return { status: 'unavailable' };
  }
}
