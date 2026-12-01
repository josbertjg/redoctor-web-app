'use client';

import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type HoverSync = {
  get: () => string | null;
  set: (id: string | null) => void;
  subscribe: (listener: (id: string | null) => void) => () => void;
};

/**
 * Lightweight pub-sub channel that links a specialist card in the list to its
 * pin on the map directly in the DOM, without re-rendering React trees on
 * every pointer movement.
 */
export function createHoverSync(): HoverSync {
  let current: string | null = null;
  const listeners = new Set<(id: string | null) => void>();
  return {
    get: () => current,
    set: (next) => {
      if (current === next) return;
      current = next;
      for (const listener of listeners) listener(current);
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function useHoverSync(): HoverSync {
  const [sync] = useState(createHoverSync);
  return sync;
}

/**
 * A result's place in the list. The pointer on it, or the focus inside it,
 * makes its pin stand out on the map: listened to on the element itself
 * (the card is not a control; its links are, and the pin follows them too).
 */
export function HoverSyncItem({
  id,
  hover,
  children,
}: {
  id: string;
  hover: HoverSync;
  children: ReactNode;
}) {
  const item = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const node = item.current;
    const card = node?.firstElementChild;
    if (!(card instanceof HTMLElement)) return;
    if (hover.get() === id) card.setAttribute('data-active', '');
  });

  useEffect(() => {
    const node = item.current;
    if (!node) return;
    const syncCard = (activeId: string | null) => {
      const card = node.firstElementChild;
      if (!(card instanceof HTMLElement)) return;
      if (activeId === id) card.setAttribute('data-active', '');
      else card.removeAttribute('data-active');
    };
    syncCard(hover.get());
    const unsubscribe = hover.subscribe(syncCard);

    const enter = () => {
      hover.set(id);
    };
    const leave = () => {
      if (hover.get() === id) hover.set(null);
    };
    const focusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (next instanceof Node && node.contains(next)) return;
      if (hover.get() === id) hover.set(null);
    };

    node.addEventListener('mouseenter', enter);
    node.addEventListener('mouseleave', leave);
    node.addEventListener('focusin', enter);
    node.addEventListener('focusout', focusOut);
    return () => {
      unsubscribe();
      if (hover.get() === id) hover.set(null);
      node.removeEventListener('mouseenter', enter);
      node.removeEventListener('mouseleave', leave);
      node.removeEventListener('focusin', enter);
      node.removeEventListener('focusout', focusOut);
    };
  }, [id, hover]);

  return <li ref={item}>{children}</li>;
}
