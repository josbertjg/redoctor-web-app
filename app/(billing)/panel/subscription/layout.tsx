import type { ReactNode } from 'react';

import { PanelSurface } from '@/app/ui/layout/panel-surface';

/*
 * «Mi suscripción» and its sub-pages (receipts, balance, coupons): each sits
 * on the narrow white reading sheet over the panel's blue scene.
 */
export default function SubscriptionLayout({
  children,
}: {
  children: ReactNode;
}) {
  return <PanelSurface width="narrow">{children}</PanelSurface>;
}
