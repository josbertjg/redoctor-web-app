// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  appBridgeLinks,
  appStoreUrl,
  isAppOwnedPath,
  parseLinkOrigin,
  playStoreUrl,
  toAndroidIntentUrl,
  toAppSchemeUrl,
  universalLinkComponents,
  withOrigin,
  withoutOrigin,
} from './deep-links';

type PublishedComponent = { '/': string; exclude?: boolean };

const readWellKnown = (name: string): unknown =>
  JSON.parse(
    readFileSync(join(process.cwd(), 'public/.well-known', name), 'utf8'),
  );

const asComponents = (published: readonly PublishedComponent[]) =>
  published.map((component) =>
    component.exclude
      ? { path: component['/'], exclude: component.exclude }
      : { path: component['/'] },
  );

describe('universalLinkComponents', () => {
  it('matches the components published in the AASA file, in order', () => {
    const aasa = readWellKnown('apple-app-site-association') as {
      applinks: { details: { components: PublishedComponent[] }[] };
    };

    expect(
      asComponents(
        aasa.applinks.details.flatMap((detail) => detail.components),
      ),
    ).toEqual([...universalLinkComponents]);
  });

  it('matches the dynamic rules published for Android, in order', () => {
    const statements = readWellKnown('assetlinks.json') as {
      relation_extensions?: Record<
        string,
        { dynamic_app_link_components?: PublishedComponent[] } | undefined
      >;
    }[];

    // One list for the site and the app: Android takes any of two at random.
    expect(
      asComponents(
        statements.flatMap(
          (statement) =>
            statement.relation_extensions?.[
              'delegate_permission/common.handle_all_urls'
            ]?.dynamic_app_link_components ?? [],
        ),
      ),
    ).toEqual([...universalLinkComponents]);
  });
});

describe('isAppOwnedPath', () => {
  it('recognizes the pages the app shows, one by one', () => {
    expect(isAppOwnedPath('/s/123')).toBe(true);
    expect(isAppOwnedPath('/panel/subscription')).toBe(true);
    expect(isAppOwnedPath('/panel/agenda')).toBe(true);
    expect(isAppOwnedPath('/panel/agenda/2026-10-08')).toBe(true);
    expect(isAppOwnedPath('/panel/reports')).toBe(true);
    expect(isAppOwnedPath('/home/home/my-subscription')).toBe(true);
  });

  it('leaves the rest of the panel to the browser, the web’s own pages included', () => {
    expect(isAppOwnedPath('/panel')).toBe(false);
    expect(isAppOwnedPath('/panel/invoices')).toBe(false);
    expect(isAppOwnedPath('/panel/subscription/invoices')).toBe(false);
    // The booking and the search are the web's own, out of the profile's
    // `/s/*` (`/search` starts with `/s`, not with `/s/`).
    expect(isAppOwnedPath('/book/123')).toBe(false);
    expect(isAppOwnedPath('/search')).toBe(false);
    expect(isAppOwnedPath('/search?q=cardio&lat=10.49&lng=-66.88')).toBe(false);
  });

  it('never takes the payment, at its address or at the one it had', () => {
    expect(isAppOwnedPath('/pay')).toBe(false);
    expect(isAppOwnedPath('/pay?plan=profesional')).toBe(false);
    expect(isAppOwnedPath('/panel/subscription/pay')).toBe(false);
    expect(isAppOwnedPath('/panel/subscription/pay?origin=email-4')).toBe(
      false,
    );
  });

  it('no longer claims the Spanish names, which only redirect now', () => {
    expect(isAppOwnedPath('/suscripcion')).toBe(false);
    expect(isAppOwnedPath('/agenda/2026-10-01')).toBe(false);
  });

  it('leaves the patient’s pages alone', () => {
    expect(isAppOwnedPath('/appointments')).toBe(false);
    expect(isAppOwnedPath('/')).toBe(false);
  });
});

describe('parseLinkOrigin', () => {
  it('accepts the origins of the app, physical QR/social links and the emails', () => {
    expect(parseLinkOrigin('whatsapp-invitation')).toBe('whatsapp-invitation');
    expect(parseLinkOrigin('share-profile')).toBe('share-profile');
    expect(parseLinkOrigin('desk-qr')).toBe('desk-qr');
    expect(parseLinkOrigin('door-qr')).toBe('door-qr');
    expect(parseLinkOrigin('ig-bio')).toBe('ig-bio');
    expect(parseLinkOrigin('email-12')).toBe('email-12');
  });

  it('rejects anything else', () => {
    expect(parseLinkOrigin('email-')).toBeUndefined();
    expect(parseLinkOrigin('facebook')).toBeUndefined();
    expect(parseLinkOrigin('')).toBeUndefined();
    expect(parseLinkOrigin(null)).toBeUndefined();
  });
});

describe('withoutOrigin', () => {
  it('drops only the origin parameter', () => {
    expect(
      withoutOrigin('https://redoctorapp.com/s/1?origin=share-profile&x=1'),
    ).toBe('https://redoctorapp.com/s/1?x=1');
  });
});

describe('withOrigin', () => {
  it('tags a link with the channel it is handed out through, keeping the rest', () => {
    expect(
      withOrigin(
        'https://redoctorapp.com/i/tok?for=self',
        'whatsapp-invitation',
      ),
    ).toBe('https://redoctorapp.com/i/tok?for=self&origin=whatsapp-invitation');
    expect(
      withOrigin(
        'https://redoctorapp.com/i/tok?origin=share-profile',
        'share-invitation',
      ),
    ).toBe('https://redoctorapp.com/i/tok?origin=share-invitation');
  });
});

describe('toAppSchemeUrl', () => {
  it('swaps the scheme and keeps the host and path', () => {
    expect(toAppSchemeUrl('https://redoctorapp.com/a/abc')).toBe(
      'redoctor://redoctorapp.com/a/abc',
    );
  });

  it('drops the fragment', () => {
    expect(toAppSchemeUrl('https://redoctorapp.com/s/1#reviews')).toBe(
      'redoctor://redoctorapp.com/s/1',
    );
  });
});

describe('toAndroidIntentUrl', () => {
  it('builds an intent with the app scheme, the package and a fallback', () => {
    expect(
      toAndroidIntentUrl(
        'https://redoctorapp.com/i/token',
        'com.redoctor.mobileapp',
        'https://redoctorapp.com/i/token',
      ),
    ).toBe(
      'intent://redoctorapp.com/i/token#Intent;scheme=redoctor;package=com.redoctor.mobileapp;' +
        'S.browser_fallback_url=https%3A%2F%2Fredoctorapp.com%2Fi%2Ftoken;end',
    );
  });
});

describe('store URLs', () => {
  it('stay off while the ids are empty', () => {
    expect(appStoreUrl(undefined)).toBeUndefined();
    expect(playStoreUrl(undefined)).toBeUndefined();
  });

  it('point at the listings once the ids exist', () => {
    expect(appStoreUrl('1234567890')).toBe(
      'https://apps.apple.com/app/id1234567890',
    );
    expect(playStoreUrl('com.redoctor.mobileapp')).toBe(
      'https://play.google.com/store/apps/details?id=com.redoctor.mobileapp',
    );
  });
});

describe('appBridgeLinks', () => {
  const page = 'https://redoctorapp.com/panel/subscription';
  const iPhone = {
    isIOS: true,
    isAndroid: false,
    isAndroidChrome: false,
    isDesktop: false,
  };
  const androidChrome = {
    isIOS: false,
    isAndroid: true,
    isAndroidChrome: true,
    isDesktop: false,
  };
  const desktop = {
    isIOS: false,
    isAndroid: false,
    isAndroidChrome: false,
    isDesktop: true,
  };
  const pilot = { androidPackage: 'com.redoctor.mobileapp' };
  const published = {
    ...pilot,
    appStoreId: '1234567890',
    playStoreId: 'com.redoctor.mobileapp',
  };

  it('keeps the specialist pages on the same path', () => {
    expect(
      appBridgeLinks(
        'https://redoctorapp.com/panel/agenda/2026-10-08',
        iPhone,
        pilot,
      ).openApp,
    ).toBe('redoctor://redoctorapp.com/panel/agenda/2026-10-08');
  });

  it('opens the app through its scheme on an iPhone', () => {
    expect(appBridgeLinks(page, iPhone, pilot)).toEqual({
      openApp: 'redoctor://redoctorapp.com/panel/subscription',
      appStore: undefined,
      playStore: undefined,
      storeRedirect: undefined,
    });
  });

  it('uses an intent with this page as the way back on Android Chrome', () => {
    expect(appBridgeLinks(page, androidChrome, pilot).openApp).toBe(
      toAndroidIntentUrl(page, 'com.redoctor.mobileapp', page),
    );
  });

  it('offers nothing to open on a computer', () => {
    expect(appBridgeLinks(page, desktop, pilot).openApp).toBeUndefined();
  });

  it('offers only the store of the platform once the listings exist', () => {
    expect(appBridgeLinks(page, iPhone, published)).toMatchObject({
      appStore: 'https://apps.apple.com/app/id1234567890',
      playStore: undefined,
      storeRedirect: 'https://apps.apple.com/app/id1234567890',
    });
    const android = appBridgeLinks(page, androidChrome, published);
    expect(android).toMatchObject({
      appStore: undefined,
      storeRedirect: android.playStore,
    });
    expect(android.openApp).toContain(
      `S.browser_fallback_url=${encodeURIComponent(android.playStore ?? '')}`,
    );
    expect(appBridgeLinks(page, desktop, published)).toMatchObject({
      appStore: 'https://apps.apple.com/app/id1234567890',
      playStore:
        'https://play.google.com/store/apps/details?id=com.redoctor.mobileapp',
      storeRedirect: undefined,
    });
  });
});
