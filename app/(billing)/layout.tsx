import type { ReactNode } from 'react';

import { PanelFrame } from '@/app/ui/layout/panel-frame';
import { PanelSurface } from '@/app/ui/layout/panel-surface';

import { PaySkeleton } from './_components/pay-skeleton';

/*
 * Module M13 in the specialist's panel: «Mi suscripción» and its pages
 * under `/panel/subscription`, and the payment at `/pay`, out of the paths
 * the app opens (AGENTS.md §6). The frame holds no global white sheet so
 * `/pay` renders its centered wizard card directly on the blue scene (Figma
 * `4799:509`–`4801:2321`), while `/panel/subscription/*` wraps its own
 * reading surface.
 */
export default function BillingLayout({ children }: { children: ReactNode }) {
  return (
    <PanelFrame
      fallback={
        <PanelSurface width="narrow" className="mx-auto rounded-2xl shadow-lg">
          <PaySkeleton />
        </PanelSurface>
      }
    >
      {children}
    </PanelFrame>
  );
}
