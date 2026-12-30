import Form from 'next/form';
import type { Dictionary } from '@/i18n/dictionaries/en';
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

interface FormProps {
  t: Dictionary;
  defaultValue?: string;
}

export function SongForm({ t, defaultValue }: FormProps) {
  return (
    <SearchForm
      action={`/${t.locale}`}
      name="q"
      label={t.forms.songLabel}
      placeholder={t.forms.songPlaceholder}
      button={t.forms.search}
      minLength={2}
      maxLength={100}
      defaultValue={defaultValue}
    />
  );
}

export function VibeForm({ t, defaultValue }: FormProps) {
  return (
    <SearchForm
      action={`/${t.locale}/vibe`}
      name="vibe"
      label={t.forms.vibeLabel}
      placeholder={t.forms.vibePlaceholder}
      button={t.forms.play}
      minLength={3}
      maxLength={200}
      defaultValue={defaultValue}
    />
  );
}
