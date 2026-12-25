import Form from 'next/form';
import styles from './SearchForm.module.css';

export function SearchForm({ defaultValue = '' }: { defaultValue?: string }) {
  return (
    <Form action="/" className={styles.form} role="search">
      <label htmlFor="q" className={styles.label}>
        Song or artist
      </label>
      <input
        id="q"
        name="q"
        type="search"
        className={styles.input}
        defaultValue={defaultValue}
        placeholder="brooklyn baby, poltergeist banks…"
        minLength={2}
        maxLength={100}
        required
        autoComplete="off"
      />
      <button type="submit" className={styles.button}>
        Search
      </button>
    </Form>
  );
}
