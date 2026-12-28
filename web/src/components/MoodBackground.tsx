import type { CSSProperties } from 'react';
import { mixtapeMood } from '@/lib/mood';
import type { Track } from '@/lib/types';
import styles from './MoodBackground.module.css';

/** A glow behind the page drawn from the mixtape's audio features. Pure CSS: no image, no client JavaScript. */
export function MoodBackground({ tracks }: { tracks: Track[] }) {
  const mood = mixtapeMood(tracks);
  if (!mood) {
    return null;
  }

  const style = {
    '--mood-hue': mood.hue,
    '--mood-light': mood.light,
    '--mood-glow': mood.glow,
    '--mood-bar': `${mood.barSeconds}s`,
    '--mood-pulse': mood.pulse,
    '--mood-drift': `${mood.driftSeconds}s`,
    '--mood-grain': mood.grain,
  } as CSSProperties;

  return (
    <div className={styles.mood} style={style} aria-hidden="true">
      <div className={styles.glow} />
    </div>
  );
}
