import Link from 'next/link';
import { getRecentRecommendations } from '@/lib/api';
import type { Track } from '@/lib/types';
import { Genres } from './Genres';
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

function TrackLink({ track }: { track: Track }) {
  return (
    <Link href={`/tracks/${track.id}`} className={styles.track}>
      {track.name} <span className={styles.artists}>· {track.artists.join(', ')}</span>
    </Link>
  );
}

export async function RecentFeed() {
  const recent = await getRecentRecommendations();
  if (recent.length === 0) {
    return null;
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>What others are listening to</h2>
      <p className={styles.note}>Recent requests as the AI described them, never in the listener’s own words.</p>
      <ul className={styles.list}>
        {recent.map((item) => (
          <li
            key={`${item.createdAt}-${item.tracks[0].id}`}
            className={styles.item}
            style={{ '--label': labelColor(item.vibe.genres[0] ?? '') } as React.CSSProperties}
          >
            {item.reference && (
              <p className={styles.reference}>
                From <TrackLink track={item.reference} />
              </p>
            )}
            <p className={styles.description}>{item.vibe.description}</p>
            <Genres genres={item.vibe.genres} />
            <ul className={styles.picks}>
              {item.tracks.map((track) => (
                <li key={track.id}>
                  <TrackLink track={track} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
