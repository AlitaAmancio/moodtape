import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { Recommendations, RecommendationsSkeleton } from '@/components/Recommendations';
import { Bone } from '@/components/Skeleton';
import { SpotifyEmbed } from '@/components/SpotifyEmbed';
import { getTrackRecommendations, TRACK_ID } from '@/lib/api';
import styles from './page.module.css';

export default function TrackPage({ params }: PageProps<'/tracks/[id]'>) {
  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        ← New search
      </Link>
      <Suspense
        fallback={
          <>
            <section className={styles.reference} aria-hidden="true">
              <Bone width="16rem" height="2.5rem" />
              <Bone width="9rem" />
              <Bone height="152px" />
            </section>
            <Loading>Recording your mixtape…</Loading>
            <RecommendationsSkeleton />
          </>
        }
      >
        <TrackRecommendations params={params} />
      </Suspense>
    </div>
  );
}

async function TrackRecommendations({ params }: Pick<PageProps<'/tracks/[id]'>, 'params'>) {
  const { id } = await params;
  if (!TRACK_ID.test(id)) {
    notFound();
  }
  const result = await getTrackRecommendations(id);
  if (result.status === 'rate-limited') {
    return <p className={styles.status}>You have asked for a lot of recommendations. Try again in a minute; the AI’s free quota is shared by every visitor.</p>;
  }
  if (result.status !== 'ok') {
    notFound();
  }
  const { data } = result;
  const { reference } = data;
  if (!reference) {
    notFound();
  }

  return (
    <>
      <section className={styles.reference}>
        <h1 className={styles.title}>{reference.name}</h1>
        <p className={styles.artists}>{reference.artists.join(', ')}</p>
        <SpotifyEmbed trackId={reference.id} title={reference.name} size="large" />
      </section>
      <Recommendations {...data} />
    </>
  );
}
