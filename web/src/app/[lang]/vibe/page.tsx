import Link from 'next/link';
import { Suspense } from 'react';
import { Loading } from '@/components/Loading';
import { Recommendations, RecommendationsSkeleton } from '@/components/Recommendations';
import { VibeForm } from '@/components/SearchForm';
import { getDictionary } from '@/i18n/dictionary';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { getVibeRecommendations } from '@/lib/api';
import styles from './page.module.css';

type SearchParams = PageProps<'/[lang]/vibe'>['searchParams'];

export default async function VibePage({ searchParams }: PageProps<'/[lang]/vibe'>) {
  const t = await getDictionary();
  return (
    <div className={styles.page}>
      <Link href={`/${t.locale}`} className={styles.back}>
        {t.mixtape.newSearch}
      </Link>
      <Suspense fallback={<VibeForm t={t} />}>
        <Vibe t={t} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Vibe({ t, searchParams }: { t: Dictionary; searchParams: SearchParams }) {
  const { vibe } = await searchParams;
  const text = typeof vibe === 'string' ? vibe.trim() : '';

  return (
    <>
      <VibeForm t={t} defaultValue={text} />
      {text.length >= 3 && (
        <Suspense
          key={text}
          fallback={
            <>
              <Loading>{t.mixtape.recording}</Loading>
              <RecommendationsSkeleton t={t} />
            </>
          }
        >
          <VibeRecommendations t={t} vibe={text} />
        </Suspense>
      )}
    </>
  );
}

async function VibeRecommendations({ t, vibe }: { t: Dictionary; vibe: string }) {
  const result = await getVibeRecommendations(vibe);
  switch (result.status) {
    case 'ok':
      return <Recommendations t={t} {...result.data} />;
    case 'rate-limited':
      return <p className={styles.status}>{t.mixtape.rateLimited}</p>;
    default:
      return <p className={styles.status}>{t.mixtape.unavailable}</p>;
  }
}
