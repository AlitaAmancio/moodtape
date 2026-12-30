import styles from './SpotifyEmbed.module.css';

interface Props {
  trackId: string;
  /** Accessible name of the player, e.g. "Spotify player: Poltergeist". */
  title: string;
  size?: 'compact' | 'large';
}

/** Spotify's embed player: plays a 30-second preview, or the full track for signed-in listeners. */
export function SpotifyEmbed({ trackId, title, size = 'compact' }: Props) {
  return (
    <iframe
      className={styles.embed}
      src={`https://open.spotify.com/embed/track/${trackId}?theme=0`}
      title={title}
      height={size === 'large' ? 152 : 80}
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
    />
  );
}
