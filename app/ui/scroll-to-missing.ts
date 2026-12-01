import { toast } from './toast';

export type BookingSectionKind = 'office' | 'date' | 'slot';

const missingToastId = 'missing-field-notice';

/**
 * Scrolls the nearest scrollable container smoothly so `target` comes into
 * comfortable view, respecting `prefers-reduced-motion` and test environments.
 */
export function scrollToMissing(
  target: Element | null | undefined,
  reducedMotion = false,
): void {
  if (!target || typeof target.scrollIntoView !== 'function') return;
  target.scrollIntoView({
    block: 'center',
    behavior: reducedMotion ? 'auto' : 'smooth',
  });
}

/**
 * Announces what the person still needs to choose or fill via a single
 * non-stacking warning toast and scrolls straight to the pending section.
 */
export function warnMissing(
  message: string,
  target?: Element | null,
  reducedMotion = false,
): void {
  toast.warning(message, { id: missingToastId });
  scrollToMissing(target, reducedMotion);
}

/** Finds a tagged booking section (`office`, `date`, `slot`) inside `scope`. */
export function missingBookingSection(
  scope: ParentNode | null | undefined,
  kind: BookingSectionKind,
): HTMLElement | null {
  return (
    scope?.querySelector<HTMLElement>(`[data-booking-section="${kind}"]`) ??
    null
  );
}
