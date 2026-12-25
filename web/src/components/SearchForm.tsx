import Form from 'next/form';
import styles from './SearchForm.module.css';

interface SearchFormProps {
  /** The page the form navigates to, with the value as `?<name>=`. */
  action: string;
  name: string;
  label: string;
  placeholder: string;
  button: string;
  minLength: number;
  maxLength: number;
  defaultValue?: string;
}

export function SearchForm({ action, name, label, placeholder, button, minLength, maxLength, defaultValue = '' }: SearchFormProps) {
  return (
    <Form action={action} className={styles.form} role="search">
      <label htmlFor={name} className={styles.label}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type="search"
        className={styles.input}
        defaultValue={defaultValue}
        placeholder={placeholder}
        minLength={minLength}
        maxLength={maxLength}
        required
        autoComplete="off"
      />
      <button type="submit" className={styles.button}>
        {button}
      </button>
    </Form>
  );
}

export function SongForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <SearchForm
      action="/"
      name="q"
      label="Or start from a song you love"
      placeholder="brooklyn baby, poltergeist banks…"
      button="Search"
      minLength={2}
      maxLength={100}
      defaultValue={defaultValue}
    />
  );
}

export function VibeForm({ defaultValue }: { defaultValue?: string }) {
  return (
    <SearchForm
      action="/vibe"
      name="vibe"
      label="Describe a vibe"
      placeholder="melancholic but danceable, for a late-night drive"
      button="▶ Play"
      minLength={3}
      maxLength={200}
      defaultValue={defaultValue}
    />
  );
}
