import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Genres } from '@/components/Genres';
import { SpotifyEmbed } from '@/components/SpotifyEmbed';
import { getSimilarTracks, TRACK_ID } from '@/lib/api';
import styles from './page.module.css';

export default function TrackPage({ params }: PageProps<'/tracks/[id]'>) {
  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        ← New search
      </Link>
      <Suspense fallback={<p className={styles.status}>Finding songs that sound alike…</p>}>
        <SimilarTracks params={params} />
      </Suspense>
    </div>
  );
}

async function SimilarTracks({ params }: Pick<PageProps<'/tracks/[id]'>, 'params'>) {
  const { id } = await params;
  const data = TRACK_ID.test(id) ? await getSimilarTracks(id) : null;
  if (!data) {
    notFound();
  }
  const { track, similar } = data;

  return (
    <>
      <section className={styles.reference}>
        <h1 className={styles.title}>{track.name}</h1>
        <p className={styles.artists}>{track.artists.join(', ')}</p>
        <SpotifyEmbed trackId={track.id} title={track.name} size="large" />
      </section>

      <section>
        <h2 className={styles.heading}>Closest in sound</h2>
        <ol className={styles.list}>
          {similar.map((s) => (
            <li key={s.id} className={styles.item}>
              <SpotifyEmbed trackId={s.id} title={s.name} />
              <div className={styles.meta}>
                <Genres genres={s.genres} />
                <Link href={`/tracks/${s.id}`} className={styles.more}>
                  More like this →
                </Link>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
