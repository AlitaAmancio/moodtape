// No server-only imports here: the proxy and the language switcher use this file too.

export const LOCALES = ['en', 'pt', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';

/** Each language's name, written in that language, for the switcher. */
export const LOCALE_NAMES: Record<Locale, string> = { en: 'English', pt: 'Português', es: 'Español' };

export function hasLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}
