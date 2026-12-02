// @vitest-environment node
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';

import { buildLandingPlans, planIds, usd } from '@/tests/factories/billing';
import { apiUrl } from '@/tests/msw/api-url';
import { server } from '@/tests/msw/server';

import { getLandingPlans } from './plans';

describe('getLandingPlans', () => {
  it('reads the public plans from /billing/landing/plans, sorted cheapest first', async () => {
    server.use(
      http.get(apiUrl('/billing/landing/plans'), () =>
        HttpResponse.json({
          plans: [
            {
              id: planIds.corporate,
              name: 'Corporativo',
              description: null,
              price: usd(6000),
              maxActiveClinics: null,
              canExportReports: true,
            },
            ...buildLandingPlans().reverse(),
          ],
        }),
      ),
    );

    const result = await getLandingPlans();

    expect(result.status).toBe('offered');
    if (result.status !== 'offered') throw new Error('No plans');
    expect(result.plans.map((plan) => plan.name)).toEqual([
      'Esencial',
      'Profesional',
      'Corporativo',
    ]);
  });

  it('returns unavailable cleanly while an environment’s API has not deployed the route yet (404)', async () => {
    server.use(
      http.get(apiUrl('/billing/landing/plans'), () =>
        HttpResponse.json(
          {
            code: 'ERR_1004',
            message: 'Cannot GET /api/v1/billing/landing/plans',
          },
          { status: 404 },
        ),
      ),
    );

    expect(await getLandingPlans()).toEqual({ status: 'unavailable' });
  });

  it('says the plans are unavailable when the API fails', async () => {
    server.use(
      http.get(apiUrl('/billing/landing/plans'), () =>
        HttpResponse.json(
          { code: 'ERR_9999', message: 'Something broke' },
          { status: 500 },
        ),
      ),
    );

    expect(await getLandingPlans()).toEqual({ status: 'unavailable' });
  });
});
