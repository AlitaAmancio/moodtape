import { notFound } from 'next/navigation';
import { lang } from 'next/root-params';
import { en } from './dictionaries/en';
import { es } from './dictionaries/es';
import { pt } from './dictionaries/pt';
import { hasLocale, type Locale } from './locales';

const dictionaries = { en, pt, es };

/** The visitor's language, read from the URL (`/pt/...`) wherever it is needed on the server. */
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!hasLocale(value)) {
    notFound();
  }
  return value;
}

export async function getDictionary() {
  return dictionaries[await getLocale()];
}
