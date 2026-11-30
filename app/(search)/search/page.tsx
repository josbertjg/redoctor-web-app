import type { Metadata } from 'next';

import { getTranslations } from 'next-intl/server';

import { searchSpecialists } from '@/app/lib/data/search';
import {
  getFeaturedSpecialists,
  getPopularSpecialties,
} from '@/app/lib/data/search-highlights';
import { getSearchCatalog } from '@/app/lib/data/specialties';
import { todayInCaracas } from '@/app/lib/format/date-of-birth';
import { pageNamespaces } from '@/app/lib/i18n/client-messages';
import { toSearchPage, type SearchPage } from '@/app/lib/schemas/search';
import type { FeaturedSpecialists } from '@/app/lib/schemas/search-highlights';
import { locationCoordinates } from '@/app/lib/search/location';
import {
  hasCriteria,
  parseSearchQuery,
  toSearchRequest,
} from '@/app/lib/search/query';
import { brandOpenGraph } from '@/app/lib/site';

import { Swirl } from '@/app/ui/decor';
import { MessagesScope } from '@/app/ui/messages-scope';
import { MotionProvider } from '@/app/ui/motion/provider';
import { PageTransition } from '@/app/ui/motion/view-transitions';

import { SearchHeader } from '../_components/search-header';
import { SearchNavigationProvider } from '../_components/search-navigation';
import { SearchResults } from '../_components/search-results';

/*
 * `/search` (M16, Figma `4701:4379`): the specialists a patient looks for,
 * on the brand-blue scene with its swirl and floating white bar. The search
 * is in the address — what, where, how far, from when — and the first page
 * of results comes with the HTML, read on the server; the rest is read in
 * the browser through `/api/search`. With nothing asked, the patient's
 * highlights (REDOC-177): the most booked specialties and the best rated
 * specialists. Listed by no app (AGENTS.md §6); never indexed.
 */

export async function generateMetadata(): Promise<Metadata> {
  const [t, site] = await Promise.all([
    getTranslations('search.web'),
    getTranslations('metadata'),
  ]);
  return {
    title: t('metaTitle'),
    description: t('metaDescription'),
    robots: { index: false, follow: false },
    openGraph: brandOpenGraph({
      title: t('metaTitle'),
      description: t('metaDescription'),
      siteName: site('siteName'),
      imageAlt: site('ogImageAlt'),
    }),
  };
}

export default async function SearchPage({
  searchParams,
}: PageProps<'/search'>) {
  const params = await searchParams;
  const today = todayInCaracas();
  const query = parseSearchQuery(params, today);
  const [catalog, popular] = await Promise.all([
    getSearchCatalog(),
    getPopularSpecialties(),
  ]);
  // The most booked specialties, or the catalog's first when they cannot be read.
  const topSpecialties = popular ?? catalog;
  const specialtyName =
    catalog.find((specialty) => specialty.id === query.specialtyId)?.name ??
    null;

  // A first page the server cannot read is not the page's end: the browser
  // asks again, with «Reintentar» in hand (apiFetch reported it already).
  let initialPage: SearchPage | null = null;
  let featured: FeaturedSpecialists | null = null;
  if (hasCriteria(query)) {
    try {
      initialPage = toSearchPage(
        await searchSpecialists(toSearchRequest(query, 1)),
      );
    } catch {
      initialPage = null;
    }
  } else {
    featured = await getFeaturedSpecialists(
      query.location.kind === 'country'
        ? null
        : locationCoordinates(query.location),
    );
  }

  return (
    <MessagesScope namespaces={pageNamespaces.search}>
      <MotionProvider>
        <SearchNavigationProvider>
          <div
            data-search-shade-host=""
            className="relative isolate flex flex-1 flex-col overflow-clip bg-primary"
          >
            <Swirl
              variant="bg-1"
              className="top-[-14rem] left-[-15rem] w-[110rem]"
            />
            <SearchHeader
              catalog={catalog}
              topSpecialties={topSpecialties}
              query={query}
              specialtyName={specialtyName}
            />
            <PageTransition>
              <main className="relative z-10 flex flex-1 flex-col">
                <SearchResults
                  query={query}
                  specialtyName={specialtyName}
                  initialPage={initialPage}
                  topSpecialties={topSpecialties}
                  featured={featured}
                  today={today}
                />
              </main>
            </PageTransition>
          </div>
        </SearchNavigationProvider>
      </MotionProvider>
    </MessagesScope>
  );
}
