import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, screen } from '@testing-library/react';
import { createTranslator } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { defaultLocale } from '@/app/lib/i18n/config';
import messages from '@/app/lib/i18n/messages/es.json';
import { meResponseSchema, toAccount } from '@/app/lib/schemas/identity';

import { buildMeResponse } from '@/tests/factories/identity';
import { specialistSession, specialistUser } from '@/tests/panel';
import { renderWithIntl } from '@/tests/render';

import { SessionContext, type Session } from '@/app/hooks/use-session';

import '@/app/ui/notifications/bell-popover';
import { PanelFrame } from './panel-frame';

const hints = vi.hoisted(() => ({ panel: false }));

vi.mock('next/headers', () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) =>
        name === 'redoctor-panel' && hints.panel ? { value: '1' } : undefined,
    }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => '/panel',
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock('next-intl/server', () => ({
  getTranslations: (namespace?: string) =>
    Promise.resolve(
      createTranslator({
        locale: defaultLocale,
        messages,
        ...(namespace ? { namespace: namespace as never } : {}),
      }),
    ),
  getMessages: () => Promise.resolve(messages),
}));

vi.mock('@/app/ui/messages-scope', () => ({
  MessagesScope: ({ children }: { children: ReactNode }) => children,
}));

function patientLoadingSession(): Session {
  return {
    status: 'signed-in',
    expected: true,
    user: specialistUser,
    account: null,
    accountStatus: 'loading',
    accountError: null,
    accountRetrying: false,
    retryAccount: vi.fn(),
    signOut: vi.fn(() => Promise.resolve()),
    addSignOutTask: () => () => undefined,
    firebaseReady: true,
    prepareSignIn: () => undefined,
  };
}

function patientReadySession(): Session {
  return {
    ...patientLoadingSession(),
    account: toAccount(meResponseSchema.parse(buildMeResponse())),
    accountStatus: 'ready',
  };
}

async function renderFrame(session: Session) {
  const ui = await PanelFrame({
    fallback: <div data-testid="specialist-skeleton">Esqueleto panel</div>,
    children: <div>Contenido especialista</div>,
  });
  return renderWithIntl(
    <QueryClientProvider client={new QueryClient()}>
      <SessionContext.Provider value={session}>{ui}</SessionContext.Provider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  hints.panel = false;
});

describe('PanelFrame', () => {
  it('hides the specialist sidebar and skeleton from a patient session without the panel cookie', async () => {
    hints.panel = false;
    await renderFrame(patientLoadingSession());

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('specialist-skeleton')).not.toBeInTheDocument();

    cleanup();
    await renderFrame(patientReadySession());

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.queryByTestId('specialist-skeleton')).not.toBeInTheDocument();
  });

  it('shows the specialist sidebar and skeleton immediately when the panel cookie is set', async () => {
    hints.panel = true;
    await renderFrame(patientLoadingSession());

    expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
    expect(screen.getByTestId('specialist-skeleton')).toBeInTheDocument();
  });

  it('reveals the specialist sidebar once a specialist account resolves even without the prior cookie', async () => {
    hints.panel = false;
    await renderFrame(specialistSession());

    expect(screen.getAllByRole('navigation').length).toBeGreaterThan(0);
    expect(screen.getByText('Contenido especialista')).toBeInTheDocument();
  });
});
