import { initialsOf } from '@/app/lib/format/names';
import { sizedPhotoUrl } from '@/app/lib/photos';
import type { SearchResult } from '@/app/lib/schemas/search';
import type { Coordinates } from '@/app/lib/search/location';

/*
 * The pins on the results' map (Figma `4701:4379`), kept apart from React:
 * a circular photo pin per result (the nearest office, with initials when
 * there is no photo or it fails), the point searched from, and which pin
 * stands out. Never goes through `/_next/image` (AGENTS.md §8.12).
 */

type MarkerLibrary = google.maps.MarkerLibrary;
type Marker = google.maps.marker.AdvancedMarkerElement;

type Pin = {
  marker: Marker;
  element: HTMLElement;
  coordinates: Coordinates;
  active: boolean;
};

export type MarkerHandlers = {
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
};

/** 44 px circle (meets touch target §8.5): blue-300 ring at rest, primary when active. */
const pinClass =
  'relative flex size-11 translate-y-1/2 animate-scale-in cursor-pointer items-center justify-center overflow-hidden rounded-full bg-surface-variant text-label-md font-semibold text-grey-700 shadow-md ring-3 ring-blue-300 transition-[scale,box-shadow] duration-fast ease-house select-none data-active:scale-115 data-active:shadow-lg data-active:ring-primary';

const photoPixels = 132;

/** A circular specialist portrait pin, falling back to initials when missing or broken. */
function createPin(result: SearchResult): HTMLElement {
  const pin = document.createElement('div');
  pin.className = pinClass;
  pin.addEventListener(
    'animationend',
    () => {
      pin.classList.remove('animate-scale-in');
    },
    { once: true },
  );

  const initials = document.createElement('span');
  initials.setAttribute('aria-hidden', 'true');
  initials.textContent = initialsOf(result.name);
  pin.append(initials);

  if (typeof result.photoUrl === 'string' && result.photoUrl !== '') {
    const img = document.createElement('img');
    img.src = sizedPhotoUrl(result.photoUrl, photoPixels);
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    img.setAttribute('referrerpolicy', 'no-referrer');
    img.className =
      'absolute inset-0 size-full rounded-full object-cover opacity-0 transition-opacity duration-fast ease-house';
    img.addEventListener('load', () => {
      img.classList.remove('opacity-0');
      img.classList.add('opacity-100');
    });
    img.addEventListener('error', () => {
      img.remove();
    });
    pin.append(img);
    if (img.complete && img.naturalWidth > 0) {
      img.classList.remove('opacity-0');
      img.classList.add('opacity-100');
    }
  }

  return pin;
}

/** The point searched from: a blue dot in a soft halo. */
function createDot(): HTMLElement {
  const dot = document.createElement('div');
  dot.className =
    'size-4 translate-y-1/2 animate-scale-in rounded-full bg-verified ring-4 ring-verified/30';
  dot.addEventListener(
    'animationend',
    () => {
      dot.classList.remove('animate-scale-in');
    },
    { once: true },
  );
  return dot;
}

function detachMarker(marker: Marker): void {
  try {
    marker.map = null;
  } catch {
    // Google's AdvancedMarkerElement throws (`getRootNode`) if torn down after
    // a Maps auth or runtime failure; the map itself is leaving anyway.
  }
}

export type MarkerStore = ReturnType<typeof createMarkerStore>;

export function createMarkerStore(
  map: google.maps.Map,
  library: MarkerLibrary,
  handlers: () => MarkerHandlers,
) {
  const pins = new Map<string, Pin>();
  let dot: { marker: Marker; point: Coordinates; title: string } | null = null;

  return {
    /** One pin per result, kept while the result stays; the rest go. */
    sync(results: readonly SearchResult[], title: (name: string) => string) {
      const keep = new Set(results.map((result) => result.id));
      for (const [id, pin] of pins) {
        if (!keep.has(id)) {
          detachMarker(pin.marker);
          pins.delete(id);
        }
      }
      for (const result of results) {
        const nextCoordinates = result.office.coordinates;
        const existing = pins.get(result.id);
        if (existing) {
          if (
            existing.coordinates.lat !== nextCoordinates.lat ||
            existing.coordinates.lng !== nextCoordinates.lng
          ) {
            existing.marker.position = nextCoordinates;
            existing.coordinates = nextCoordinates;
          }
          continue;
        }
        const element = createPin(result);
        const marker = new library.AdvancedMarkerElement({
          map,
          position: nextCoordinates,
          content: element,
          title: title(result.name),
          zIndex: 1,
          gmpClickable: true,
        });
        marker.addEventListener('gmp-click', () => {
          handlers().onSelect(result.id);
        });
        element.addEventListener('mouseenter', () => {
          handlers().onHover(result.id);
        });
        element.addEventListener('mouseleave', () => {
          handlers().onHover(null);
        });
        pins.set(result.id, {
          marker,
          element,
          coordinates: nextCoordinates,
          active: false,
        });
      }
    },

    /** The point searched from, kept steady when unchanged, or none. */
    place(point: Coordinates | null, title: string) {
      if (
        point &&
        dot?.point.lat === point.lat &&
        dot.point.lng === point.lng &&
        dot.title === title
      ) {
        return;
      }
      if (dot) {
        detachMarker(dot.marker);
        dot = null;
      }
      if (point) {
        const marker = new library.AdvancedMarkerElement({
          map,
          position: point,
          content: createDot(),
          title,
          zIndex: -1,
        });
        dot = { marker, point, title };
      }
    },

    /** Only the pins whose active state changed are touched in the DOM. */
    highlight(ids: readonly (string | null)[]) {
      const active = new Set(ids);
      for (const [id, pin] of pins) {
        const standsOut = active.has(id);
        if (pin.active === standsOut) continue;
        pin.active = standsOut;
        if (standsOut) pin.element.setAttribute('data-active', '');
        else pin.element.removeAttribute('data-active');
        pin.marker.zIndex = standsOut ? 2 : 1;
      }
    },

    /** When every marker shares one coordinate, returns it so zoom never bounces. */
    singlePoint(): Coordinates | null {
      let only: Coordinates | null = null;
      const visit = (point: Coordinates) => {
        if (only === null) {
          only = point;
          return true;
        }
        return only.lat === point.lat && only.lng === point.lng;
      };
      for (const pin of pins.values()) {
        if (!visit(pin.coordinates)) return null;
      }
      if (dot && !visit(dot.point)) return null;
      return only;
    },

    /** Every pin and the point, as a box to fit the map to. */
    bounds(): google.maps.LatLngBounds | null {
      const bounds = new google.maps.LatLngBounds();
      let any = false;
      for (const pin of pins.values()) {
        const position = pin.marker.position;
        if (position) {
          bounds.extend(position);
          any = true;
        }
      }
      if (dot?.marker.position) {
        bounds.extend(dot.marker.position);
        any = true;
      }
      return any ? bounds : null;
    },

    clear() {
      for (const pin of pins.values()) detachMarker(pin.marker);
      pins.clear();
      if (dot) detachMarker(dot.marker);
      dot = null;
    },
  };
}
