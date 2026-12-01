'use client';

import { useLayoutEffect, useRef, type ReactNode, type Ref } from 'react';

import ArrowBack from '@material-symbols/svg-400/rounded/arrow_back.svg?svgr';
import Close from '@material-symbols/svg-400/rounded/close.svg?svgr';
import { useTranslations } from 'next-intl';
import { Dialog } from 'radix-ui';

import { cn } from '@/app/lib/utils';

import { Icon } from './icons';
import { m, useDragControls, useReducedMotion } from './motion';
import { MotionProvider } from './motion/provider';

type SheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** The body: it scrolls between the fixed title and the fixed footer. */
  children: ReactNode;
  /** The primary action, always in view at the bottom (AGENTS.md §8.8). */
  footer?: ReactNode;
  /**
   * A step of the flow behind this one, in the same sheet (one sheet at a
   * time): an arrow before the title goes back to it.
   */
  onBack?: (() => void) | undefined;
  /**
   * Breakpoint up to which the dialog behaves as a draggable bottom sheet
   * (`sm` = phones < 640px by default; `lg` = phones and tablets < 1024px).
   */
  mobileMode?: 'sm' | 'lg' | undefined;
  /** Optional ref to the inner scrollable body container. */
  bodyRef?: Ref<HTMLDivElement> | undefined;
  className?: string | undefined;
};

/**
 * What one step of a flow puts in a sheet: its title, its body and its
 * footer. A flow hands its steps to whichever sheet hosts it — its own, or
 * the sheet it was opened from (one sheet at a time, AGENTS.md §8.8).
 */
export type SheetStep = {
  title: string;
  description?: string | undefined;
  body: ReactNode;
  footer?: ReactNode;
};

/** How far down, or how fast, a drag has to go to close the sheet. */
const closeDistance = 120;
const closeSpeed = 600;

/*
 * The one sheet (AGENTS.md §8.8): a bottom sheet on phones, dragged down by
 * its handle to close, and a centred dialog from tablets up. Radix gives
 * the focus trap, Escape, the overlay's click, the scroll lock and the
 * labels; Motion the drag. The body scrolls between a fixed title and a
 * fixed footer, so the primary action never leaves the screen, keyboard
 * open included (dvh). A flow with several steps changes them inside the
 * same sheet: one sheet at a time.
 *
 * The sheets are controlled, with no Radix trigger, so Radix cannot give the
 * focus back on closing: the sheet remembers what had it when it opened —
 * the button that opened it — and returns it there.
 */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  onBack,
  mobileMode = 'sm',
  bodyRef,
  className,
}: SheetProps) {
  const t = useTranslations();
  const drag = useDragControls();
  const reduced = useReducedMotion();
  const opener = useRef<HTMLElement | null>(null);

  // Before Radix moves the focus inside (its effect runs after this one).
  useLayoutEffect(() => {
    if (!open) return;
    opener.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <MotionProvider>
          <Dialog.Content
            asChild
            {...(description ? {} : { 'aria-describedby': undefined })}
            onCloseAutoFocus={(event) => {
              const target = opener.current;
              opener.current = null;
              if (target?.isConnected) {
                event.preventDefault();
                target.focus();
              }
            }}
          >
            <m.div
              drag={reduced ? false : 'y'}
              dragControls={drag}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 1 }}
              onDragEnd={(_, info) => {
                if (
                  info.offset.y > closeDistance ||
                  info.velocity.y > closeSpeed
                ) {
                  onOpenChange(false);
                }
              }}
              className={cn(
                'fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-2xl bg-background shadow-lg outline-none',
                'data-[state=closed]:animate-sheet-down data-[state=open]:animate-sheet-up',
                mobileMode === 'lg'
                  ? [
                      'lg:inset-x-auto lg:top-1/2 lg:bottom-auto lg:left-1/2 lg:max-h-[85dvh] lg:w-[calc(100%-2*var(--spacing-gutter))] lg:max-w-md lg:-translate-x-1/2 lg:-translate-y-1/2 lg:rounded-2xl',
                      'lg:data-[state=closed]:animate-fade-out lg:data-[state=open]:animate-scale-in',
                    ]
                  : [
                      'sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[85dvh] sm:w-[calc(100%-2*var(--spacing-gutter))] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl',
                      'sm:data-[state=closed]:animate-fade-out sm:data-[state=open]:animate-scale-in',
                    ],
                className,
              )}
            >
              <div
                aria-hidden="true"
                onPointerDown={(event) => {
                  drag.start(event);
                }}
                className={cn(
                  'flex shrink-0 cursor-grab touch-none justify-center pt-3 pb-1',
                  mobileMode === 'lg' ? 'lg:hidden' : 'sm:hidden',
                )}
              >
                <span className="h-1.5 w-10 rounded-full bg-grey-300" />
              </div>
              <header
                className={cn(
                  'flex shrink-0 items-start gap-3 px-gutter pt-2 pb-3 sm:px-6',
                  mobileMode === 'lg' ? 'lg:pt-6' : 'sm:pt-6',
                )}
              >
                {onBack ? (
                  <button
                    type="button"
                    aria-label={t('back')}
                    onClick={onBack}
                    className="-mt-2 -ml-2 flex size-touch shrink-0 animate-fade-in items-center justify-center rounded-full text-text-secondary transition-colors duration-fast ease-house outline-none hover:bg-white-200 focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Icon icon={ArrowBack} size={24} />
                  </button>
                ) : null}
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Dialog.Title className="text-title-lg text-text-primary">
                    {title}
                  </Dialog.Title>
                  {description ? (
                    <Dialog.Description className="text-body-md text-text-secondary">
                      {description}
                    </Dialog.Description>
                  ) : null}
                </div>
                <Dialog.Close
                  aria-label={t('close')}
                  className="-mt-2 -mr-2 flex size-touch shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors duration-fast ease-house outline-none hover:bg-white-200 focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <Icon icon={Close} size={24} />
                </Dialog.Close>
              </header>
              <div
                ref={bodyRef}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-gutter pb-4 sm:px-6"
              >
                {children}
              </div>
              {footer ? (
                <footer
                  className={cn(
                    'shrink-0 border-t border-divider bg-background px-gutter pt-3 pb-[max(env(safe-area-inset-bottom),--spacing(3))] sm:px-6',
                    mobileMode === 'lg' ? 'lg:pb-6' : 'sm:pb-6',
                  )}
                >
                  {footer}
                </footer>
              ) : null}
            </m.div>
          </Dialog.Content>
        </MotionProvider>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
