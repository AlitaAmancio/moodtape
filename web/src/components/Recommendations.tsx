import Link from 'next/link';
import type { RecommendationsResponse } from '@/lib/types';
import { Genres } from './Genres';
import { SpotifyEmbed } from './SpotifyEmbed';
import styles from './Recommendations.module.css';

export function Recommendations({ vibe, aiAssisted, tracks }: RecommendationsResponse) {
  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>{aiAssisted ? 'Picked for this vibe' : 'Closest in sound'}</h2>
      {vibe && (
        <div className={styles.vibe}>
          <p className={styles.description}>{vibe.description}</p>
          <Genres genres={vibe.genres} />
        </div>
      )}
      {!aiAssisted && (
        <p className={styles.notice}>
          The AI could not pick tracks right now (its free quota may be used up), so these are the closest in sound.
        </p>
      )}
      <ol className={styles.list}>
        {tracks.map((track) => (
          <li key={track.id} className={styles.item}>
            <SpotifyEmbed trackId={track.id} title={track.name} />
            {track.reason && <p className={styles.reason}>{track.reason}</p>}
            <div className={styles.meta}>
              <Genres genres={track.genres} />
              <Link href={`/tracks/${track.id}`} className={styles.more}>
                More like this →
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
