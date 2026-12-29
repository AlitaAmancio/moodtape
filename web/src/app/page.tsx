import Link from 'next/link';
import { Suspense } from 'react';
import { FindSimilar } from '@/components/FindSimilar';
import { Genres } from '@/components/Genres';
import { RecentFeed, RecentFeedSkeleton } from '@/components/RecentFeed';
import { Bone, LoadingStatus } from '@/components/Skeleton';
import { SongForm, VibeForm } from '@/components/SearchForm';
import { searchTracks } from '@/lib/api';
import styles from './page.module.css';

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <div className={styles.page}>
      <section>
        <h1 className={styles.title}>Find songs for the mood you are in</h1>
        <p className={styles.lead}>Pick a song you love or describe a vibe, and an AI picks matching tracks from the catalog, saying why.{' '}
          <Link href="/catalog" className={styles.catalogLink}>
            What’s in the catalog?
          </Link>
        </p>
      </section>
      <div className={styles.forms}>
        <VibeForm />
        {/* The query comes from the URL, known only at request time: the empty form is the fallback. */}
        <Suspense fallback={<SongForm />}>
          <SongSearch searchParams={searchParams} />
        </Suspense>
      </div>
      {/* Below both forms rather than under the song form, so wide screens use the whole row. */}
      <Suspense fallback={null}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
      <Suspense fallback={<RecentFeedSkeleton />}>
        <RecentFeed />
      </Suspense>
    </div>
  );
}

type SearchProps = Pick<PageProps<'/'>, 'searchParams'>;

async function readQuery(searchParams: SearchProps['searchParams']): Promise<string> {
  const { q } = await searchParams;
  return typeof q === 'string' ? q.trim() : '';
}

async function SongSearch({ searchParams }: SearchProps) {
  return <SongForm defaultValue={await readQuery(searchParams)} />;
}

async function SearchResults({ searchParams }: SearchProps) {
  const query = await readQuery(searchParams);
  if (query.length < 2) {
    return null;
  }

  return (
    <section className={styles.search} aria-label="Search results">
      <Suspense key={query} fallback={<ResultsSkeleton />}>
        <Results query={query} />
      </Suspense>
    </section>
  );
}

async function Results({ query }: { query: string }) {
  const tracks = await searchTracks(query);

  if (tracks.length === 0) {
    return <FindSimilar query={query} missing />;
  }

  return (
    <>
      <ul className={styles.results}>
        {tracks.map((track) => (
          <li key={track.id}>
            <Link href={`/tracks/${track.id}`} className={styles.result}>
              <span className={styles.name}>{track.name}</span>
              <span className={styles.artists}>{track.artists.join(', ')}</span>
              <Genres genres={track.genres} />
            </Link>
          </li>
        ))}
      </ul>
      <FindSimilar query={query} missing={false} />
    </>
  );
}

function ResultsSkeleton() {
  return (
    <>
      <LoadingStatus>Searching…</LoadingStatus>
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
