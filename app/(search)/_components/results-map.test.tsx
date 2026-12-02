import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { pageNamespaces } from '@/app/lib/i18n/client-messages';
import { searchResponseSchema, toSearchPage } from '@/app/lib/schemas/search';

import {
  buildSearchResponse,
  buildSearchResult,
} from '@/tests/factories/search';
import { renderWithPageMessages } from '@/tests/render';

import { createHoverSync, HoverSyncItem } from './hover-sync-item';
import { ResultsMap } from './results-map';

vi.mock('@/app/lib/public-env', () => ({
  publicEnv: {
    googleMaps: {
      apiKey: 'test-maps-key',
      mapId: 'DEMO_MAP_ID',
    },
  },
}));

const results = () =>
  toSearchPage(searchResponseSchema.parse(buildSearchResponse())).results;

type TestMapsWindow = Window & {
  google?: unknown;
  gm_authFailure?: (() => void) | undefined;
  __redoctorGoogleMapsReady?: (() => void) | undefined;
};

afterEach(() => {
  vi.resetModules();
  const win = window as TestMapsWindow;
  delete win.google;
  delete win.gm_authFailure;
  delete win.__redoctorGoogleMapsReady;
  document.head
    .querySelectorAll('script[src*="maps.googleapis.com"]')
    .forEach((el) => {
      el.remove();
    });
});

describe('ResultsMap', () => {
  it('catches synchronous Google Maps marker crashes when key auth fails and never crashes remounts', async () => {
    let brokenRuntime = false;

    class FakeMap {
      addListener() {
        return { remove: () => undefined };
      }
      fitBounds() {
        return undefined;
      }
      getZoom() {
        return 12;
      }
      setZoom() {
        return undefined;
      }
    }

    class FakeBounds {
      private empty = true;
      extend() {
        this.empty = false;
      }
      isEmpty() {
        return this.empty;
      }
    }

    class FakeAdvancedMarkerElement {
      private currentMap: unknown;
      content: HTMLElement;
      constructor(opts: { map: unknown; content: HTMLElement }) {
        if (brokenRuntime) {
          // Exact crash Google Maps throws after RefererNotAllowedMapError:
          const broken = undefined as unknown as Record<string, unknown>;
          Object.keys(broken.keys as Record<string, unknown>);
        }
        this.currentMap = opts.map;
        this.content = opts.content;
      }
      get map() {
        return this.currentMap;
      }
      set map(next: unknown) {
        if (brokenRuntime && next === null) {
          throw new TypeError(
            "Cannot read properties of undefined (reading 'getRootNode')",
          );
        }
        this.currentMap = next;
      }
      addEventListener() {
        return undefined;
      }
    }

    const win = window as TestMapsWindow;
    const installGoogle = () => {
      win.google = {
        maps: {
          LatLngBounds: FakeBounds,
          event: {
            addListenerOnce: () => ({ remove: () => undefined }),
          },
          importLibrary: (name: string) => {
            if (name === 'maps') return Promise.resolve({ Map: FakeMap });
            if (name === 'marker') {
              return Promise.resolve({
                AdvancedMarkerElement: FakeAdvancedMarkerElement,
              });
            }
            return Promise.resolve({});
          },
        },
      };
    };

    const props = {
      results: results(),
      point: null,
      activeId: null,
      selectedId: null,
      onHover: () => undefined,
      onSelect: () => undefined,
      onSearchArea: () => undefined,
    };

    // Visit 1: script loads, then Google fires gm_authFailure and corrupts marker internals.
    const first = renderWithPageMessages(
      <ResultsMap {...props} />,
      pageNamespaces.search,
    );

    installGoogle();
    await act(async () => {
      win.__redoctorGoogleMapsReady?.();
      await Promise.resolve();
    });

    act(() => {
      brokenRuntime = true;
      win.gm_authFailure?.();
    });

    expect(
      await screen.findByText('No pudimos cargar el mapa.'),
    ).toBeInTheDocument();
    first.unmount();

    // Visit 2 (client navigation back to /search or filter change): must NOT throw!
    renderWithPageMessages(<ResultsMap {...props} />, pageNamespaces.search);

    expect(
      await screen.findByText('No pudimos cargar el mapa.'),
    ).toBeInTheDocument();
  });

  it('scales only the hovered specialist pin without re-rendering the map, refitting bounds or recreating markers', async () => {
    const { ResultsMap: FreshResultsMap } = await import('./results-map');
    const fitBounds = vi.fn();
    const setCenter = vi.fn();
    const setZoom = vi.fn();
    const createdMarkers: {
      content: HTMLElement;
      zIndex: number | undefined;
    }[] = [];

    let mapOptions: google.maps.MapOptions | undefined;

    class FakeMap {
      constructor(_host: HTMLElement, options: google.maps.MapOptions) {
        mapOptions = options;
      }
      addListener() {
        return { remove: () => undefined };
      }
      fitBounds = fitBounds;
      setCenter = setCenter;
      getZoom() {
        return 12;
      }
      setZoom = setZoom;
    }

    class FakeBounds {
      extend() {
        return undefined;
      }
    }

    class FakeAdvancedMarkerElement {
      map: unknown;
      position: unknown;
      content: HTMLElement;
      zIndex: number | undefined;
      private listeners = new Map<string, () => void>();
      constructor(opts: {
        map: unknown;
        position: unknown;
        content: HTMLElement;
        zIndex?: number;
      }) {
        this.map = opts.map;
        this.position = opts.position;
        this.content = opts.content;
        this.zIndex = opts.zIndex;
        createdMarkers.push(this);
      }
      addEventListener(type: string, cb: () => void) {
        this.listeners.set(type, cb);
      }
    }

    const win = window as TestMapsWindow;
    win.google = {
      maps: {
        LatLngBounds: FakeBounds,
        event: {
          addListenerOnce: () => ({ remove: () => undefined }),
          clearInstanceListeners: () => undefined,
        },
        importLibrary: (name: string) => {
          if (name === 'core') {
            return Promise.resolve({
              ControlPosition: { INLINE_END_BLOCK_START: 20 },
            });
          }
          if (name === 'maps') return Promise.resolve({ Map: FakeMap });
          if (name === 'marker') {
            return Promise.resolve({
              AdvancedMarkerElement: FakeAdvancedMarkerElement,
            });
          }
          return Promise.resolve({});
        },
      },
    };

    const twoResults = toSearchPage(
      searchResponseSchema.parse(
        buildSearchResponse({
          data: [
            buildSearchResult({
              specialistId: 'sp-1',
              displayName: 'Ana Pérez',
              nearestOffice: {
                ...buildSearchResult().nearestOffice,
                latitude: 10.49,
                longitude: -66.88,
              },
            }),
            buildSearchResult({
              specialistId: 'sp-2',
              displayName: 'Luis Rojas',
              nearestOffice: {
                ...buildSearchResult().nearestOffice,
                id: 'off-2',
                latitude: 10.2,
                longitude: -67.99,
              },
            }),
          ],
        }),
      ),
    ).results;

    const hover = createHoverSync();
    let mapRenders = 0;

    function TrackedMap() {
      mapRenders += 1;
      return (
        <div>
          <ul>
            <HoverSyncItem id="sp-1" hover={hover}>
              <article data-testid="card-1">Ana Pérez</article>
            </HoverSyncItem>
            <HoverSyncItem id="sp-2" hover={hover}>
              <article data-testid="card-2">Luis Rojas</article>
            </HoverSyncItem>
          </ul>
          <FreshResultsMap
            results={twoResults}
            point={{ lat: 10.5, lng: -66.9 }}
            searchKey="q=cardio"
            hover={hover}
            selectedId={null}
            onSelect={() => undefined}
            onSearchArea={() => undefined}
          />
        </div>
      );
    }

    renderWithPageMessages(<TrackedMap />, pageNamespaces.search);

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    // Initial mount created 2 pins + 1 blue dot, placed zoom at top-right, and framed bounds once.
    expect(mapOptions?.zoomControlOptions).toEqual({ position: 20 });
    expect(createdMarkers).toHaveLength(3);
    expect(fitBounds).toHaveBeenCalledTimes(1);
    const rendersAfterReady = mapRenders;

    const [pin1, pin2] = createdMarkers;
    if (!pin1 || !pin2) throw new Error('Expected two specialist pins');
    const card1 = screen.getByTestId('card-1');
    const card2 = screen.getByTestId('card-2');
    const item1 = card1.parentElement;
    const item2 = card2.parentElement;
    if (!item1 || !item2) throw new Error('Expected HoverSyncItem wrappers');

    // Hovering card 1 scales pin 1 and highlights card 1 with 0 map re-renders or fitBounds.
    fireEvent.mouseEnter(item1);
    expect(pin1.content).toHaveAttribute('data-active', '');
    expect(pin1.zIndex).toBe(2);
    expect(pin2.content).not.toHaveAttribute('data-active');
    expect(pin2.zIndex).toBe(1);
    expect(card1).toHaveAttribute('data-active', '');

    // Moving straight to card 2 swaps active pin cleanly.
    fireEvent.mouseLeave(item1);
    fireEvent.mouseEnter(item2);
    expect(pin1.content).not.toHaveAttribute('data-active');
    expect(pin1.zIndex).toBe(1);
    expect(pin2.content).toHaveAttribute('data-active', '');
    expect(pin2.zIndex).toBe(2);
    expect(card2).toHaveAttribute('data-active', '');

    // Leaving card 2 returns pin 2 to rest.
    fireEvent.mouseLeave(item2);
    expect(pin2.content).not.toHaveAttribute('data-active');
    expect(pin2.zIndex).toBe(1);

    // Hovering pin 1 directly on the map also highlights card 1 in the list.
    fireEvent.mouseEnter(pin1.content);
    expect(card1).toHaveAttribute('data-active', '');
    expect(pin1.content).toHaveAttribute('data-active', '');
    fireEvent.mouseLeave(pin1.content);
    expect(card1).not.toHaveAttribute('data-active');

    expect(mapRenders).toBe(rendersAfterReady);
    expect(fitBounds).toHaveBeenCalledTimes(1);
    expect(createdMarkers).toHaveLength(3);
  });
});
