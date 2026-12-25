import styles from './Genres.module.css';

export function Genres({ genres }: { genres: string[] }) {
  return (
    <ul className={styles.genres} aria-label="Genres">
      {genres.map((genre) => (
        <li key={genre}>{genre}</li>
      ))}
    </ul>
  );
}
