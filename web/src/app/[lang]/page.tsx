import Link from 'next/link';
import { Suspense } from 'react';
import { FindSimilar } from '@/components/FindSimilar';
import { Genres } from '@/components/Genres';
import { RecentFeed, RecentFeedSkeleton } from '@/components/RecentFeed';
import { SongForm, VibeForm } from '@/components/SearchForm';
import { Bone, LoadingStatus } from '@/components/Skeleton';
import { getDictionary } from '@/i18n/dictionary';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { searchTracks } from '@/lib/api';
import styles from './page.module.css';

type SearchParams = PageProps<'/[lang]'>['searchParams'];

export default async function Home({ searchParams }: PageProps<'/[lang]'>) {
  const t = await getDictionary();
  return (
    <div className={styles.page}>
      <section>
        <h1 className={styles.title}>{t.home.title}</h1>
        <p className={styles.lead}>
          {t.home.lead}{' '}
          <Link href={`/${t.locale}/catalog`} className={styles.catalogLink}>
            {t.home.catalogLink}
          </Link>
        </p>
      </section>
      <div className={styles.forms}>
        <VibeForm t={t} />
        {/* The query comes from the URL, known only at request time: the empty form is the fallback. */}
        <Suspense fallback={<SongForm t={t} />}>
          <SongSearch t={t} searchParams={searchParams} />
        </Suspense>
      </div>
      {/* Below both forms rather than under the song form, so wide screens use the whole row. */}
      <Suspense fallback={null}>
        <SearchResults t={t} searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<RecentFeedSkeleton t={t} />}>
        <RecentFeed />
      </Suspense>
    </div>
  );
}

async function readQuery(searchParams: SearchParams): Promise<string> {
  const { q } = await searchParams;
  return typeof q === 'string' ? q.trim() : '';
}

async function SongSearch({ t, searchParams }: { t: Dictionary; searchParams: SearchParams }) {
  return <SongForm t={t} defaultValue={await readQuery(searchParams)} />;
}

async function SearchResults({ t, searchParams }: { t: Dictionary; searchParams: SearchParams }) {
  const query = await readQuery(searchParams);
  if (query.length < 2) {
    return null;
  }

  return (
    <section className={styles.search} aria-label={t.home.results}>
      <Suspense key={query} fallback={<ResultsSkeleton t={t} />}>
        <Results t={t} query={query} />
      </Suspense>
    </section>
  );
}

async function Results({ t, query }: { t: Dictionary; query: string }) {
  const tracks = await searchTracks(query);

  if (tracks.length === 0) {
    return <FindSimilar t={t} query={query} missing />;
  }

  return (
    <>
      <ul className={styles.results}>
        {tracks.map((track) => (
          <li key={track.id}>
            <Link href={`/${t.locale}/tracks/${track.id}`} className={styles.result}>
              <span className={styles.name}>{track.name}</span>
              <span className={styles.artists}>{track.artists.join(', ')}</span>
              <Genres genres={track.genres} />
            </Link>
          </li>
        ))}
      </ul>
      <FindSimilar t={t} query={query} missing={false} />
    </>
  );
}

function ResultsSkeleton({ t }: { t: Dictionary }) {
  return (
    <>
      <LoadingStatus>{t.home.searching}</LoadingStatus>
      <ul className={styles.results} aria-hidden="true">
        {Array.from({ length: 6 }, (_, index) => (
          <li key={index} className={styles.result}>
            <Bone width="70%" />
            <Bone width="45%" />
            <Bone width="5rem" height="1.25em" />
          </li>
        ))}
      </ul>
    </>
  );
}
