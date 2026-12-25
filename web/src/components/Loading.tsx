import styles from './Loading.module.css';

/** Two cassette reels turning, with a status message for screen readers and sighted visitors. */
export function Loading({ children }: { children: React.ReactNode }) {
  return (
    <p className={styles.loading} role="status">
      <span className={styles.reels} aria-hidden="true">
        <span className={styles.reel} />
        <span className={styles.reel} />
      </span>
      {children}
    </p>
  );
}
