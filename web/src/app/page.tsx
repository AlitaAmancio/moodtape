import Link from 'next/link';
import { Suspense } from 'react';
import { FindSimilar } from '@/components/FindSimilar';
import { Loading } from '@/components/Loading';
import { Genres } from '@/components/Genres';
import { RecentFeed } from '@/components/RecentFeed';
import { SongForm, VibeForm } from '@/components/SearchForm';
import { searchTracks } from '@/lib/api';
import styles from './page.module.css';

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <div className={styles.page}>
      <section>
        <h1 className={styles.title}>Find songs for the mood you are in</h1>
        <p className={styles.lead}>Pick a song you love or describe a vibe, and an AI picks matching tracks from the catalog, saying why.</p>
      </section>
      <div className={styles.forms}>
        <VibeForm />
        <div className={styles.column}>
          {/* The query comes from the URL, known only at request time: the empty form is the fallback. */}
          <Suspense fallback={<SongForm />}>
            <Search searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
      <Suspense fallback={null}>
        <RecentFeed />
      </Suspense>
    </div>
  );
}

async function Search({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim() : '';

  return (
    <>
      <SongForm defaultValue={query} />
      {query.length >= 2 && (
        <Suspense key={query} fallback={<Loading>Searching…</Loading>}>
          <Results query={query} />
        </Suspense>
      )}
    </>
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
