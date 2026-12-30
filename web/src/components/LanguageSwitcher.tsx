'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { LOCALE_NAMES, LOCALES, type Locale } from '@/i18n/locales';
import styles from './LanguageSwitcher.module.css';

interface Props {
  current: string;
  label: string;
}

/** Links to the same page in each language, keeping the query (the search or the vibe). */
export function LanguageSwitcher({ current, label }: Props) {
  const pathname = usePathname();
  const query = useSearchParams().toString();
  const rest = pathname.split('/').slice(2).join('/');
  return (
    <Switcher current={current} label={label} href={(locale) => `/${locale}${rest ? `/${rest}` : ''}${query ? `?${query}` : ''}`} />
  );
}

/** Before the browser knows the address: each language's home page. */
export function LanguageSwitcherFallback({ current, label }: Props) {
  return <Switcher current={current} label={label} href={(locale) => `/${locale}`} />;
}

function Switcher({ current, label, href }: Props & { href: (locale: Locale) => string }) {
  return (
    <ul className={styles.switcher} aria-label={label}>
      {LOCALES.map((locale) => (
        <li key={locale}>
          <Link
            href={href(locale)}
            hrefLang={locale}
            lang={locale}
            title={LOCALE_NAMES[locale]}
            aria-current={locale === current ? 'true' : undefined}
            className={styles.link}
          >
            {locale.toUpperCase()}
          </Link>
        </li>
      ))}
    </ul>
  );
}
