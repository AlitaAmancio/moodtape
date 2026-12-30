import Link from 'next/link';
import { getDictionary } from '@/i18n/dictionary';
import type { Dictionary } from '@/i18n/dictionaries/en';
import { getRecentRecommendations } from '@/lib/api';
import type { Track } from '@/lib/types';
import { Genres } from './Genres';
import { Bone, LoadingStatus } from './Skeleton';
import styles from './RecentFeed.module.css';

// Label colors of the tapes on the shelf, as on the spines of the author's portfolio.
const LABEL_COLORS = ['#f2c94c', '#e8a33d', '#7fb7a4', '#5b8fd6', '#59c6d6', '#e07a9a', '#b48ef0', '#9ccf6a'];

/** The same genre always gets the same label color. */
function labelColor(genre: string): string {
  let hash = 0;
  for (const char of genre) {
    hash = (hash * 31 + char.charCodeAt(0)) | 0;
  }
  return LABEL_COLORS[Math.abs(hash) % LABEL_COLORS.length];
}

function TrackLink({ track, locale }: { track: Track; locale: string }) {
  return (
    <Link href={`/${locale}/tracks/${track.id}`} className={styles.track}>
      {track.name} <span className={styles.artists}>· {track.artists.join(', ')}</span>
    </Link>
  );
}

export async function RecentFeed() {
  const [recent, t] = await Promise.all([getRecentRecommendations(), getDictionary()]);
  if (recent.length === 0) {
    return null;
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{t.feed.heading}</h2>
      <p className={styles.note}>{t.feed.note}</p>
      <ul className={styles.list}>
        {recent.map((item) => (
          <li
            key={`${item.createdAt}-${item.tracks[0].id}`}
            className={styles.item}
            style={{ '--label': labelColor(item.vibe.genres[0] ?? '') } as React.CSSProperties}
          >
            {item.reference && (
              <p className={styles.reference}>
                {t.feed.from} <TrackLink track={item.reference} locale={t.locale} />
              </p>
            )}
            <p className={styles.description}>{item.vibe.description}</p>
            <Genres genres={item.vibe.genres} />
            <ul className={styles.picks}>
              {item.tracks.map((track) => (
                <li key={track.id}>
                  <TrackLink track={track} locale={t.locale} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Three blank tapes in the shape of the feed, so the page does not jump when it arrives. */
export function RecentFeedSkeleton({ t }: { t: Dictionary }) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{t.feed.heading}</h2>
      <p className={styles.note}>{t.feed.note}</p>
      <LoadingStatus>{t.feed.loading}</LoadingStatus>
      <ul className={styles.list}>
        {[0, 1, 2].map((index) => (
          <li key={index} className={styles.item} style={{ '--label': 'var(--border)' } as React.CSSProperties}>
            <Bone width="95%" />
            <Bone width="70%" />
            <Bone width="60%" height="1.25em" />
            <div className={styles.picks}>
              <Bone width="80%" height="0.9em" />
              <Bone width="65%" height="0.9em" />
              <Bone width="75%" height="0.9em" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
