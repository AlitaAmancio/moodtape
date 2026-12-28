import Form from 'next/form';
import styles from './FindSimilar.module.css';

interface FindSimilarProps {
  query: string;
  /** No catalog match at all, rather than matches that may not be the song the visitor meant. */
  missing: boolean;
}

/**
 * Offers the vibe flow for a song outside the catalog. A form rather than a link: links are prefetched,
 * and the AI must only be called when the visitor asks for it.
 */
export function FindSimilar({ query, missing }: FindSimilarProps) {
  return (
    <Form action="/vibe" className={missing ? styles.missing : styles.notListed}>
      <input type="hidden" name="vibe" value={`songs that sound like "${query}"`} />
      <p className={styles.text}>
        {missing ? (
          <>
            <strong>“{query}” isn’t in our catalog.</strong> The AI can still find songs from the catalog that sound like
            it, if it knows the song.
          </>
        ) : (
          'Not the song you meant? The AI can find songs that sound like it.'
        )}
      </p>
      <button type="submit" className={missing ? styles.button : styles.link}>
        ▶ Find similar songs
      </button>
    </Form>
  );
}
