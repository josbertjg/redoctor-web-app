import Link from 'next/link';

import { useTranslations } from 'next-intl';

import { routes } from '@/app/lib/routes';
import type { SearchQuery } from '@/app/lib/search/query';

import { SessionButton } from '@/app/ui/auth/session-button';
import { Logo } from '@/app/ui/logo';
import { NotificationsBell } from '@/app/ui/notifications/notifications-bell';
import type { SearchCatalog } from '@/app/ui/search/search-bar-types';
import { useSearchBarWords } from '@/app/ui/search/search-bar-words';

import { SearchHeaderBar } from './search-header-bar';
import { SearchProgress } from './search-navigation';

type SearchHeaderProps = {
  catalog: SearchCatalog;
  /** What the empty box offers: the most booked specialties, or the catalog's first. */
  topSpecialties: SearchCatalog;
  query: SearchQuery;
  specialtyName: string | null;
};

/*
 * The search page's floating white bar on the blue scene (Figma `4701:4379`),
 * matching `SiteBar` visually while keeping the editable search box (`variant="page"`)
 * and sticky behavior as the results scroll. Suggestion popups hang freely below
 * the card (no vertical overflow clipping).
 */
export function SearchHeader({
  catalog,
  topSpecialties,
  query,
  specialtyName,
}: SearchHeaderProps) {
  const t = useTranslations();
  const words = useSearchBarWords();

  return (
    <header className="sticky top-0 z-20 px-gutter pt-3 vt-search-header sm:pt-5 print:hidden">
      <div className="relative mx-auto flex w-full max-w-landing flex-col gap-2 rounded-2xl bg-pure-white p-2.5 shadow-md sm:flex-row sm:items-center sm:gap-4 sm:py-2.5 sm:pr-3 sm:pl-5 lg:py-3.5 lg:pr-7 lg:pl-8">
        <div className="flex items-center justify-between gap-2 sm:contents">
          <Link
            href={routes.home()}
            aria-label={t('common.homeLabel')}
            className="-mx-1 inline-flex min-h-touch shrink-0 items-center rounded-lg px-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Logo tone="mark" className="h-7 w-auto sm:hidden" />
            <Logo preload className="hidden h-7 w-auto sm:block lg:h-9" />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5 sm:order-last sm:ml-auto sm:gap-2">
            <NotificationsBell />
            <SessionButton className="max-sm:px-3" />
          </div>
        </div>
        <SearchHeaderBar
          catalog={catalog}
          topSpecialties={topSpecialties}
          query={query}
          specialtyName={specialtyName}
          label={t('search.findSpecialists')}
          words={words}
        />
        <div className="pointer-events-none absolute inset-x-6 bottom-0 overflow-hidden rounded-full">
          <SearchProgress />
        </div>
      </div>
    </header>
  );
}
