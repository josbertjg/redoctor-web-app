'use client';

import type { ReactNode } from 'react';

import { canUseSpecialistArea } from '@/app/lib/auth/account';

import { useSession } from '@/app/hooks/use-session';

type PanelGateProps = {
  /** The request carried the specialist panel hint cookie (`redoctor-panel=1`). */
  panelExpected: boolean;
  children: ReactNode;
};

/*
 * Keeps specialist-only chrome (the sidebar, the section tabs and the
 * panel's skeleton) off screen when a visitor or a patient-only session
 * lands on `/panel` or `/pay` without `redoctor-panel=1`, preventing a
 * flash of specialist UI before `RequireSession` redirects away. Returning
 * specialists (`panelExpected`) see it from the first byte; a specialist
 * whose cookie was not yet written gets it as soon as `/me` answers.
 */
export function PanelGate({ panelExpected, children }: PanelGateProps) {
  const { status, account } = useSession();
  const show =
    account !== null
      ? canUseSpecialistArea(account)
      : status !== 'signed-out' && panelExpected;

  return show ? children : null;
}
