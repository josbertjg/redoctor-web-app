'use client';

import { useEffect, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import {
  googleMapId,
  hasMapsAuthFailed,
  importMapsLibrary,
  markMapsAuthFailed,
  onMapsAuthFailure,
} from '@/app/lib/maps/google-maps';
import type { SearchResult } from '@/app/lib/schemas/search';
import {
  distanceBetween,
  radiusCovering,
  roundCoordinates,
  venezuelaCenter,
  type Coordinates,
  type SearchRadius,
} from '@/app/lib/search/location';
import { cn } from '@/app/lib/utils';

import { Button } from '@/app/ui/button';
import { Skeleton } from '@/app/ui/skeleton';

import { createMarkerStore, type MarkerStore } from './map-markers';

import type { HoverSync } from './hover-sync-item';

/*
 * The results on a Google map: a pin on each specialist's nearest office,
 * the point searched from, and — once the map has been moved — «Buscar en
 * esta zona», which searches from the map's middle as far as the map
 * shows. The pin of the card under the pointer stands out without
 * re-rendering the map, and a pin tapped tells the list which card to show.
 * The API loads when the map first mounts, never before, with the page's
 * nonce (app/lib/maps).
 */

type ResultsMapProps = {
  results: readonly SearchResult[];
  /** Where the search looked from; null for the whole country. */
  point: Coordinates | null;
  /** Identifies the search in the address; the camera reframes only when it changes. */
  searchKey?: string | undefined;
  hover?: HoverSync | undefined;
  activeId?: string | null | undefined;
  selectedId: string | null;
  onHover?: ((id: string | null) => void) | undefined;
  onSelect: (id: string | null) => void;
  onSearchArea: (center: Coordinates, radius: SearchRadius) => void;
  className?: string | undefined;
};

/** One pin alone would zoom to the street: the neighbourhood is enough. */
const closestZoom = 15;

export function ResultsMap({
  results,
  point,
  searchKey,
  hover,
  activeId,
  selectedId,
  onHover,
  onSelect,
  onSearchArea,
  className,
}: ResultsMapProps) {
  const t = useTranslations('search.web');
  const container = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState<{
    map: google.maps.Map;
    markers: MarkerStore;
  } | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(() =>
    hasMapsAuthFailed() ? 'failed' : 'loading',
  );
  const [moved, setMoved] = useState(false);
  const fitting = useRef(false);
  const framedKey = useRef<string | null>(null);
  const handlers = useRef({ hover, onHover, onSelect });
  const labels = useRef({
    officePin: (name: string) => t('officePin', { name }),
    yourLocation: t('yourLocation'),
  });
  const highlighted = useRef<{
    activeId: string | null;
    selectedId: string | null;
  }>({
    activeId: activeId ?? null,
    selectedId,
  });

  const effectiveSearchKey =
    searchKey ??
    `${point ? `${String(point.lat)},${String(point.lng)}` : 'country'}|${results.map((r) => r.id).join(',')}`;
  const [keyInHand, setKeyInHand] = useState(effectiveSearchKey);
  if (keyInHand !== effectiveSearchKey) {
    setKeyInHand(effectiveSearchKey);
    setMoved(false);
  }

  useEffect(() => {
    handlers.current = { hover, onHover, onSelect };
    labels.current = {
      officePin: (name: string) => t('officePin', { name }),
      yourLocation: t('yourLocation'),
    };
    highlighted.current = {
      activeId: hover ? hover.get() : (activeId ?? null),
      selectedId,
    };
  });

  // The map itself, once: the API arrives in its own time.
  useEffect(() => {
    const node = container.current;
    if (!node || hasMapsAuthFailed()) return;
    const host = document.createElement('div');
    host.className = 'size-full';
    node.append(host);
    const gone = new AbortController();
    let mapInstance: google.maps.Map | null = null;
    let markers: MarkerStore | null = null;
    // A key Google refuses for this API: the map says so, in our words.
    const stopListening = onMapsAuthFailure(() => {
      if (!gone.signal.aborted) {
        markers?.clear();
        setScene(null);
        setStatus('failed');
      }
    });
    void (async () => {
      try {
        const [core, maps, library] = await Promise.all([
          importMapsLibrary('core'),
          importMapsLibrary('maps'),
          importMapsLibrary('marker'),
        ]);
        if (gone.signal.aborted || hasMapsAuthFailed()) return;
        const zoomPosition = (core as Partial<google.maps.CoreLibrary>)
          .ControlPosition?.INLINE_END_BLOCK_START;
        const map = new maps.Map(host, {
          mapId: googleMapId(),
          center: venezuelaCenter,
          zoom: 6,
          disableDefaultUI: true,
          zoomControl: true,
          ...(zoomPosition === undefined
            ? {}
            : { zoomControlOptions: { position: zoomPosition } }),
          clickableIcons: false,
          gestureHandling: 'greedy',
        });
        mapInstance = map;
        map.addListener('dragend', () => {
          setMoved(true);
        });
        map.addListener('zoom_changed', () => {
          if (!fitting.current) setMoved(true);
        });
        markers = createMarkerStore(map, library, () => ({
          onHover: (id) => {
            handlers.current.hover?.set(id);
            handlers.current.onHover?.(id);
          },
          onSelect: (id) => {
            handlers.current.onSelect(id);
          },
        }));
        setScene({ map, markers });
        setStatus('ready');
      } catch {
        if (!gone.signal.aborted) setStatus('failed');
      }
    })();
    return () => {
      gone.abort();
      stopListening();
      framedKey.current = null;
      markers?.clear();
      try {
        if (mapInstance) {
          google.maps.event.clearInstanceListeners(mapInstance);
        }
        host.remove();
      } catch {
        // Ignore teardown errors from Google Maps internals during route change.
      }
    };
  }, []);

  // Sync specialist pins and search point without moving the camera on appends or hovers.
  useEffect(() => {
    if (!scene) return;
    try {
      scene.markers.sync(results, (name) => labels.current.officePin(name));
      scene.markers.place(point, labels.current.yourLocation);
      scene.markers.highlight([
        highlighted.current.activeId,
        highlighted.current.selectedId,
      ]);
    } catch {
      scene.markers.clear();
      queueMicrotask(markMapsAuthFailed);
    }
  }, [scene, results, point]);

  const hasResults = results.length > 0;

  // Reframe the camera only once per search query when markers are ready.
  useEffect(() => {
    if (!scene || !hasResults || framedKey.current === effectiveSearchKey) {
      return;
    }
    framedKey.current = effectiveSearchKey;
    try {
      const single = scene.markers.singlePoint();
      if (single && typeof scene.map.setCenter === 'function') {
        fitting.current = true;
        scene.map.setCenter(single);
        scene.map.setZoom(closestZoom);
        fitting.current = false;
        return;
      }
      const bounds = scene.markers.bounds();
      if (!bounds) return;
      fitting.current = true;
      scene.map.fitBounds(bounds, 56);
      const once = google.maps.event.addListenerOnce(scene.map, 'idle', () => {
        if ((scene.map.getZoom() ?? 0) > closestZoom) {
          scene.map.setZoom(closestZoom);
        }
        fitting.current = false;
        setMoved(false);
      });
      return () => {
        once.remove();
      };
    } catch {
      scene.markers.clear();
      queueMicrotask(markMapsAuthFailed);
      return;
    }
  }, [scene, effectiveSearchKey, hasResults]);

  // Hover syncs straight to the active pin in the DOM without re-rendering ResultsMap.
  useEffect(() => {
    if (!scene || !hover) return;
    const apply = (hoveredId: string | null) => {
      highlighted.current.activeId = hoveredId;
      try {
        scene.markers.highlight([hoveredId, highlighted.current.selectedId]);
      } catch {
        scene.markers.clear();
        queueMicrotask(markMapsAuthFailed);
      }
    };
    apply(hover.get());
    return hover.subscribe(apply);
  }, [scene, hover]);

  // Selected pin (or controlled activeId prop) updates highlight without touching camera.
  useEffect(() => {
    if (!scene) return;
    const currentHover = hover ? hover.get() : (activeId ?? null);
    highlighted.current = { activeId: currentHover, selectedId };
    try {
      scene.markers.highlight([currentHover, selectedId]);
    } catch {
      scene.markers.clear();
      queueMicrotask(markMapsAuthFailed);
    }
  }, [scene, hover, activeId, selectedId]);

  const searchArea = () => {
    if (!scene) return;
    const center = scene.map.getCenter();
    const bounds = scene.map.getBounds();
    if (!center || !bounds) return;
    const middle = { lat: center.lat(), lng: center.lng() };
    const corner = bounds.getNorthEast();
    const reach = distanceBetween(middle, {
      lat: corner.lat(),
      lng: corner.lng(),
    });
    setMoved(false);
    onSearchArea(roundCoordinates(middle), radiusCovering(reach));
  };

  return (
    <div
      className={cn('relative overflow-hidden bg-surface-variant', className)}
    >
      {/* Hidden, not unmounted, once Google refuses: its error panel sits inside. */}
      <div
        ref={container}
        role="application"
        aria-label={t('mapLabel')}
        aria-hidden={status === 'failed' || undefined}
        className={cn('size-full', status === 'failed' && 'invisible')}
      />
      {status === 'loading' ? (
        <Skeleton className="absolute inset-0 rounded-none" />
      ) : null}
      {status === 'failed' ? (
        <p className="absolute inset-0 flex items-center justify-center px-gutter text-center text-body-md text-text-secondary">
          {t('mapUnavailable')}
        </p>
      ) : null}
      <div
        className={cn(
          'pointer-events-none absolute inset-x-0 top-3 flex justify-center transition-[opacity,translate] duration-base ease-house',
          moved ? 'opacity-100' : '-translate-y-2 opacity-0',
        )}
      >
        <Button
          variant="white"
          size="small"
          onClick={searchArea}
          tabIndex={moved ? 0 : -1}
          aria-hidden={!moved}
          className={moved ? 'pointer-events-auto' : undefined}
        >
          {t('searchThisArea')}
        </Button>
      </div>
    </div>
  );
}
