import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { Recommendations, RecommendationsSkeleton } from '@/components/Recommendations';
import { VibeForm } from '@/components/SearchForm';
import { getVibeRecommendations } from '@/lib/api';
import styles from './page.module.css';

export default function VibePage({ searchParams }: PageProps<'/vibe'>) {
  return (
    <div className={styles.page}>
      <Link href="/" className={styles.back}>
        ← New search
      </Link>
      <Suspense fallback={<VibeForm />}>
        <Vibe searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Vibe({ searchParams }: Pick<PageProps<'/vibe'>, 'searchParams'>) {
  const { vibe } = await searchParams;
  const text = typeof vibe === 'string' ? vibe.trim() : '';

  return (
    <>
      <VibeForm defaultValue={text} />
      {text.length >= 3 && (
        <Suspense
          key={text}
          fallback={
            <>
              <Loading>Recording your mixtape…</Loading>
              <RecommendationsSkeleton />
            </>
          }
        >
          <VibeRecommendations vibe={text} />
        </Suspense>
      )}
    </>
  );
}

async function VibeRecommendations({ vibe }: { vibe: string }) {
  const result = await getVibeRecommendations(vibe);
  switch (result.status) {
    case 'ok':
      return <Recommendations {...result.data} />;
    case 'rate-limited':
      return <p className={styles.status}>You have asked for a lot of recommendations. Try again in a minute; the AI’s free quota is shared by every visitor.</p>;
    default:
      return <p className={styles.status}>The AI is unavailable right now (free-tier quota). Try again later.</p>;
  }
}
