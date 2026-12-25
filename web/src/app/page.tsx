import Link from 'next/link';
import { Suspense } from 'react';
import { Genres } from '@/components/Genres';
import { SearchForm } from '@/components/SearchForm';
import { searchTracks } from '@/lib/api';
import styles from './page.module.css';

export default function Home({ searchParams }: PageProps<'/'>) {
  return (
    <div className={styles.page}>
      <section>
        <h1 className={styles.title}>Find songs that sound like the ones you love</h1>
        <p className={styles.lead}>Search for a song, pick it, and get the tracks closest to it in sound.</p>
      </section>
      {/* The query comes from the URL, known only at request time: the empty form is the fallback. */}
      <Suspense fallback={<SearchForm />}>
        <Search searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Search({ searchParams }: Pick<PageProps<'/'>, 'searchParams'>) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim() : '';

  return (
    <>
      <SearchForm defaultValue={query} />
      {query.length >= 2 && (
        <Suspense key={query} fallback={<p className={styles.status}>Searching…</p>}>
          <Results query={query} />
        </Suspense>
      )}
    </>
  );
}

async function Results({ query }: { query: string }) {
  const tracks = await searchTracks(query);

  if (tracks.length === 0) {
    return <p className={styles.status}>No songs found for “{query}”.</p>;
  }

  return (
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
  );
}
