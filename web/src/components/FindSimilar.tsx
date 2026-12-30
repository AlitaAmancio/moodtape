import Form from 'next/form';
import type { Dictionary } from '@/i18n/dictionaries/en';
import styles from './FindSimilar.module.css';

interface FindSimilarProps {
  t: Dictionary;
  query: string;
  /** No catalog match at all, rather than matches that may not be the song the visitor meant. */
  missing: boolean;
}

/**
 * Offers the vibe flow for a song outside the catalog. A form rather than a link: links are prefetched,
 * and the AI must only be called when the visitor asks for it.
 */
export function FindSimilar({ t, query, missing }: FindSimilarProps) {
  return (
    <Form action={`/${t.locale}/vibe`} className={missing ? styles.missing : styles.notListed}>
      <input type="hidden" name="vibe" value={t.findSimilar.vibe(query)} />
      <p className={styles.text}>
        {missing ? (
          <>
            <strong>{t.findSimilar.missingTitle(query)}</strong> {t.findSimilar.missingText}
          </>
        ) : (
          t.findSimilar.notListed
        )}
      </p>
      <button type="submit" className={missing ? styles.button : styles.link}>
        {t.findSimilar.button}
      </button>
    </Form>
  );
}
