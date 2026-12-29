import Link from 'next/link';
import type { RecommendationsResponse, RecommendedTrack } from '@/lib/types';
import { Genres } from './Genres';
import { MoodBackground } from './MoodBackground';
import { Bone } from './Skeleton';
import { SpotifyEmbed } from './SpotifyEmbed';
import styles from './Recommendations.module.css';

/** Tracks per side of the tape. */
const SIDE_LENGTH = 5;

function Side({ name, tracks }: { name: 'A' | 'B'; tracks: RecommendedTrack[] }) {
  return (
    <section className={styles.side} aria-label={`Side ${name}`}>
      <h3 className={styles.sideName}>Side {name}</h3>
      <ol className={styles.list}>
        {tracks.map((track, i) => (
          <li key={track.id} className={styles.item}>
            <span className={styles.number} aria-hidden="true">
              {name}
              {i + 1}
            </span>
            <div className={styles.body}>
              <SpotifyEmbed trackId={track.id} title={track.name} />
              {track.reason && <p className={styles.reason}>{track.reason}</p>}
              <div className={styles.meta}>
                <Genres genres={track.genres} />
                <Link href={`/tracks/${track.id}`} className={styles.more}>
                  More like this →
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Recommendations({ vibe, aiAssisted, tracks }: RecommendationsResponse) {
  const sideA = tracks.slice(0, SIDE_LENGTH);
  const sideB = tracks.slice(SIDE_LENGTH);

  return (
    <section className={styles.tape}>
      <MoodBackground tracks={tracks} />
      <h2 className={styles.heading}>{aiAssisted ? 'Your mixtape' : 'Closest in sound'}</h2>
      {vibe && (
        <div className={styles.notes}>
          <p className={styles.notesLabel}>Liner notes</p>
          <p className={styles.description}>{vibe.description}</p>
          <Genres genres={vibe.genres} />
        </div>
      )}
      {!aiAssisted && (
        <p className={styles.notice}>
          The AI could not pick tracks right now (its free quota may be used up), so these are the closest in sound.
        </p>
      )}
      <div className={styles.sides}>
        <Side name="A" tracks={sideA} />
        {sideB.length > 0 && <Side name="B" tracks={sideB} />}
      </div>
    </section>
  );
}

/** The tape's shape while the AI picks: liner notes and both sides, with blank players. */
export function RecommendationsSkeleton() {
  return (
    <section className={styles.tape} aria-hidden="true">
      <div className={styles.notes}>
        <Bone width="6rem" height="0.8em" />
        <Bone width="85%" />
        <Bone width="50%" height="1.25em" />
      </div>
      <div className={styles.sides}>
        {(['A', 'B'] as const).map((name) => (
          <section key={name} className={styles.side}>
            <h3 className={styles.sideName}>Side {name}</h3>
            <ol className={styles.list}>
              {Array.from({ length: SIDE_LENGTH }, (_, i) => (
                <li key={i} className={styles.item}>
                  <span className={styles.number}>
                    {name}
                    {i + 1}
                  </span>
                  <div className={styles.body}>
                    <Bone height="80px" />
                    <Bone width="90%" />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </section>
  );
}
