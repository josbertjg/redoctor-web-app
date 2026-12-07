// @vitest-environment node
import * as Sentry from '@sentry/nextjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  disableEarlyReportBuffer,
  enableEarlyReportBuffer,
  reportApiError,
  reportError,
  reportPerson,
  setApiErrorReporter,
  setErrorReporter,
  setPersonReporter,
} from './report';
import { initSentry } from './sentry';

vi.mock('@sentry/nextjs', () => ({
  init: vi.fn(),
  setUser: vi.fn(),
  setTag: vi.fn(),
  captureMessage: vi.fn(),
  captureException: vi.fn(),
}));

afterEach(() => {
  disableEarlyReportBuffer();
  setApiErrorReporter(undefined);
  setErrorReporter(undefined);
  setPersonReporter(undefined);
  vi.clearAllMocks();
});

describe('observability early buffer and Sentry registration', () => {
  it('flushes buffered early person, API error and exception in order once initSentry runs', () => {
    const order: string[] = [];
    vi.mocked(Sentry.setUser).mockImplementation(() => {
      order.push('person');
    });
    vi.mocked(Sentry.captureMessage).mockImplementation(() => {
      order.push('apiError');
      return 'msg-1';
    });
    vi.mocked(Sentry.captureException).mockImplementation(() => {
      order.push('error');
      return 'err-1';
    });

    enableEarlyReportBuffer();
    const boom = new Error('Early hydration crash');
    reportError(boom);
    reportApiError({
      method: 'GET',
      path: '/identity/me',
      status: 502,
      code: undefined,
      kind: 'http',
    });
    reportPerson({ id: 'user-123', role: 'PATIENT' });

    initSentry({
      dsn: 'https://public@o1.ingest.us.sentry.io/2',
      environment: 'production',
    });

    expect(order).toEqual(['person', 'apiError', 'error']);
    expect(Sentry.setUser).toHaveBeenCalledWith({ id: 'user-123' });
    expect(Sentry.setTag).toHaveBeenCalledWith('role', 'PATIENT');
    expect(Sentry.captureMessage).toHaveBeenCalledWith(
      'API GET /identity/me failed (http 502)',
      expect.objectContaining({
        level: 'error',
        fingerprint: ['api-error', 'GET', '/identity/me', 'http'],
      }),
    );
    expect(Sentry.captureException).toHaveBeenCalledWith(boom);
  });

  it('drops reports when buffering is off and no reporter is registered', () => {
    reportError(new Error('Dev noise'));
    const handler = vi.fn();
    setErrorReporter(handler);

    expect(handler).not.toHaveBeenCalled();
  });
});
