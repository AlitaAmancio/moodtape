import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { Recommendations, RecommendationsSkeleton } from '@/components/Recommendations';
import { Bone } from '@/components/Skeleton';
import { SpotifyEmbed } from '@/components/SpotifyEmbed';
import { getDictionary } from '@/i18n/dictionary';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { getTrackRecommendations, TRACK_ID } from '@/lib/api';
import styles from './page.module.css';

type Params = PageProps<'/[lang]/tracks/[id]'>['params'];

export default async function TrackPage({ params }: PageProps<'/[lang]/tracks/[id]'>) {
  const t = await getDictionary();
  return (
    <div className={styles.page}>
      <Link href={`/${t.locale}`} className={styles.back}>
        {t.mixtape.newSearch}
      </Link>
      <Suspense
        fallback={
          <>
            <section className={styles.reference} aria-hidden="true">
              <Bone width="16rem" height="2.5rem" />
              <Bone width="9rem" />
              <Bone height="152px" />
            </section>
            <Loading>{t.mixtape.recording}</Loading>
            <RecommendationsSkeleton t={t} />
          </>
        }
      >
        <TrackRecommendations t={t} params={params} />
      </Suspense>
    </div>
  );
}

async function TrackRecommendations({ t, params }: { t: Dictionary; params: Params }) {
  const { id } = await params;
  if (!TRACK_ID.test(id)) {
    notFound();
  }
  const result = await getTrackRecommendations(id);
  if (result.status === 'rate-limited') {
    return <p className={styles.status}>{t.mixtape.rateLimited}</p>;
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
        <SpotifyEmbed trackId={reference.id} title={t.mixtape.player(reference.name)} size="large" />
      </section>
      <Recommendations t={t} {...data} />
    </>
  );
}
