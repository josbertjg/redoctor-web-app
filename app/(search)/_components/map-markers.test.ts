import { describe, expect, it, vi } from 'vitest';

import { searchResponseSchema, toSearchPage } from '@/app/lib/schemas/search';

import {
  buildSearchResponse,
  buildSearchResult,
} from '@/tests/factories/search';

import { createMarkerStore } from './map-markers';

class FakeBounds {
  extend() {
    return undefined;
  }
}

class FakeAdvancedMarkerElement {
  map: unknown;
  position: unknown;
  content: HTMLElement;
  title: string;
  zIndex: number | null | undefined;
  private listeners = new Map<string, () => void>();

  constructor(options: {
    map: unknown;
    position: unknown;
    content: HTMLElement;
    title?: string;
    zIndex?: number;
  }) {
    this.map = options.map;
    this.position = options.position;
    this.content = options.content;
    this.title = options.title ?? '';
    this.zIndex = options.zIndex;
  }

  addEventListener(type: string, callback: () => void) {
    this.listeners.set(type, callback);
  }

  trigger(type: string) {
    this.listeners.get(type)?.();
  }
}

describe('createMarkerStore', () => {
  it('renders circular specialist photo pins with initials fallback and active ring highlight', () => {
    vi.stubGlobal('google', {
      maps: { LatLngBounds: FakeBounds },
    });

    const created: FakeAdvancedMarkerElement[] = [];
    class TrackedMarker extends FakeAdvancedMarkerElement {
      constructor(
        options: ConstructorParameters<typeof FakeAdvancedMarkerElement>[0],
      ) {
        super(options);
        created.push(this);
      }
    }

    const onHover = vi.fn();
    const onSelect = vi.fn();
    const store = createMarkerStore(
      {} as google.maps.Map,
      {
        AdvancedMarkerElement: TrackedMarker,
      } as unknown as google.maps.MarkerLibrary,
      () => ({ onHover, onSelect }),
    );

    const results = toSearchPage(
      searchResponseSchema.parse(
        buildSearchResponse({
          data: [
            buildSearchResult({
              specialistId: 'sp-photo',
              displayName: 'Ana Pérez',
              photoUrl: 'https://lh3.googleusercontent.com/a/photo=s96-c',
            }),
            buildSearchResult({
              specialistId: 'sp-initials',
              displayName: 'Luis Rojas',
              photoUrl: null,
            }),
          ],
        }),
      ),
    ).results;

    store.sync(results, (name) => `Consultorio de ${name}`);
    expect(created).toHaveLength(2);

    const [withPhoto, withoutPhoto] = created;
    if (!withPhoto || !withoutPhoto) throw new Error('Expected two markers');

    expect(withPhoto.content.textContent).toBe('AP');
    const img = withPhoto.content.querySelector('img');
    expect(img).not.toBeNull();
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(img?.getAttribute('src')).toContain('=s132-c');
    expect(img).toHaveClass('opacity-0');

    img?.dispatchEvent(new Event('load'));
    expect(img).toHaveClass('opacity-100');

    // Broken image removes itself so the initials remain visible cleanly.
    img?.dispatchEvent(new Event('error'));
    expect(withPhoto.content.querySelector('img')).toBeNull();

    expect(withoutPhoto.content.textContent).toBe('LR');
    expect(withoutPhoto.content.querySelector('img')).toBeNull();

    store.highlight(['sp-photo']);
    expect(withPhoto.content).toHaveAttribute('data-active', '');
    expect(withPhoto.zIndex).toBe(2);
    expect(withoutPhoto.content).not.toHaveAttribute('data-active');
    expect(withoutPhoto.zIndex).toBe(1);

    withPhoto.trigger('gmp-click');
    expect(onSelect).toHaveBeenCalledWith('sp-photo');

    vi.unstubAllGlobals();
  });
});
